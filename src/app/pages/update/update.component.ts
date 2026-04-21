import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, RouterModule, Router } from '@angular/router';

import { HeaderComponent } from '../../layout/header/header.component';
import { FooterComponent } from '../../layout/footer/footer.component';

import { ArticleService } from '../../services/article.service';
import { Article } from '../../models/article';
import { Marque } from '../../models/marque';
import { Couleur } from '../../models/couleur';
import { TypeBiere } from '../../models/type-biere';
import { UpdateArticleRequest } from '../../models/update-article-request';

@Component({
	selector: 'app-update',
	standalone: true,
	imports: [CommonModule, ReactiveFormsModule, RouterModule, HeaderComponent, FooterComponent],
	templateUrl: './update.component.html',
	styleUrls: ['./update.component.css'],
})
export class UpdateComponent implements OnInit {
	// false => /update (saisie ID)
	// true  => /update/:id (édition)
	editMode = false;

	// ----------------------------
	// Formulaire "ID à modifier" (/update)
	// ----------------------------
	idForm = new FormGroup({
		id: new FormControl<number | null>(null, [Validators.required, Validators.min(1)]),
	});

	// ----------------------------
	// Etat UI
	// ----------------------------
	loading = false; // charge article ou enregistre update
	loadingRefs = false; // charge référentiels (marques/couleurs/types/volumes)

	errorMsg: string | null = null;
	successMsg: string | null = null;

	// ----------------------------
	// Données
	// ----------------------------
	articleId: number | null = null;
	article: Article | null = null;

	// Référentiels (dropdowns)
	marques: Marque[] = [];
	couleurs: Couleur[] = [];
	types: TypeBiere[] = [];
	volumes: number[] = []; // ✅ liste de volumes existants (GET /api/article/volumes)

	// ----------------------------
	// Formulaire d'édition (/update/:id)
	// ----------------------------
	form = new FormGroup({
		nomArticle: new FormControl('', [Validators.required, Validators.maxLength(60)]),
		prixAchat: new FormControl<number | null>(null, [Validators.required, Validators.min(0)]),

		// Volume sera un <select> : valeurs autorisées = this.volumes
		volume: new FormControl<number | null>(null),

		titrage: new FormControl<number | null>(null),

		marqueId: new FormControl<number | null>(null, [Validators.required]),
		couleurId: new FormControl<number | null>(null),
		typeId: new FormControl<number | null>(null),
	});

	constructor(
		private route: ActivatedRoute,
		private router: Router,
		private articleService: ArticleService,
	) {}

	ngOnInit(): void {
		this.errorMsg = null;
		this.successMsg = null;

		const idParam = this.route.snapshot.paramMap.get('id');

		// Cas /update => écran saisie ID
		if (!idParam) {
			this.editMode = false;
			this.articleId = null;
			return;
		}

		// Cas /update/:id => édition
		const id = Number(idParam);
		if (!Number.isFinite(id) || id <= 0) {
			this.editMode = false;
			this.articleId = null;
			this.errorMsg = `ID invalide dans l'URL (/update/:id). Reçu: ${idParam}`;
			return;
		}

		this.startEditMode(id);
	}

	// =========================================================
	// MODE /update : validation de l'ID
	// =========================================================
	onValidateId(): void {
		this.errorMsg = null;
		this.successMsg = null;

		if (this.idForm.invalid) {
			this.errorMsg = 'Veuillez saisir un ID valide (>= 1).';
			return;
		}

		const id = Number(this.idForm.value.id);
		this.router.navigate(['/update', id]); // => /update/:id
	}

	// =========================================================
	// MODE /update/:id : init édition
	// =========================================================
	private startEditMode(id: number): void {
		this.editMode = true;
		this.articleId = id;

		// 1) Charger listes
		this.loadRefs();

		// 2) Charger article + pré-remplir
		this.loadArticleAndFillForm();
	}

	private loadRefs(): void {
		this.loadingRefs = true;

		let doneCount = 0;
		const done = () => {
			doneCount++;
			if (doneCount >= 4) this.loadingRefs = false; // marques, couleurs, types, volumes
		};

		this.articleService.getMarques().subscribe({
			next: (data) => {
				this.marques = data ?? [];
				done();
			},
			error: (err) => {
				console.error('getMarques error', err);
				this.marques = [];
				done();
			},
		});

		this.articleService.getCouleurs().subscribe({
			next: (data) => {
				this.couleurs = data ?? [];
				done();
			},
			error: (err) => {
				console.error('getCouleurs error', err);
				this.couleurs = [];
				done();
			},
		});

		this.articleService.getTypes().subscribe({
			next: (data) => {
				this.types = data ?? [];
				done();
			},
			error: (err) => {
				console.error('getTypes error', err);
				this.types = [];
				done();
			},
		});

		// ✅ Volumes existants UNIQUEMENT
		this.articleService.getVolumes().subscribe({
			next: (data) => {
				this.volumes = (data ?? []).slice().sort((a, b) => a - b);
				done();
			},
			error: (err) => {
				console.error('getVolumes error', err);
				this.volumes = [];
				done();
			},
		});
	}

	private loadArticleAndFillForm(): void {
		if (!this.articleId) return;

		this.loading = true;
		this.errorMsg = null;
		this.successMsg = null;

		this.articleService.getById(this.articleId).subscribe({
			next: (a: Article) => {
				this.article = a ?? null;

				// Tolérance selon la forme JSON réelle (objets imbriqués ou non)
				const marqueId = (a as any)?.marque?.id ?? (a as any)?.idMarque?.id ?? null;
				const couleurId = (a as any)?.couleur?.id ?? (a as any)?.idCouleur?.id ?? null;
				const typeId = (a as any)?.typebiere?.id ?? (a as any)?.idType?.id ?? null;

				const volume = (a as any)?.volume ?? null;

				// Important : on ne propose QUE les volumes de /volumes.
				// Si volume courant n'est pas dans la liste, le select restera sur "Choisir".
				this.form.patchValue({
					nomArticle: (a as any)?.nomArticle ?? '',
					prixAchat: (a as any)?.prixAchat ?? null,
					volume: this.volumes.includes(Number(volume)) ? Number(volume) : null,
					titrage: (a as any)?.titrage ?? null,
					marqueId,
					couleurId,
					typeId,
				});

				this.loading = false;
			},
			error: (err) => {
				console.error('getById error', err);
				this.loading = false;

				if (err?.status === 404) {
					this.errorMsg = `Article introuvable : ID ${this.articleId}`;
				} else if (err?.status === 0) {
					this.errorMsg = 'API injoignable (serveur arrêté, CORS, port, etc.).';
				} else {
					this.errorMsg = `Erreur API (${err?.status ?? '???'}).`;
				}
			},
		});
	}

	onSubmit(): void {
		this.errorMsg = null;
		this.successMsg = null;

		if (!this.articleId) {
			this.errorMsg = "Aucun ID sélectionné. Va sur /update et saisis un ID.";
			return;
		}

		if (this.form.invalid) {
			this.errorMsg = 'Formulaire invalide : vérifie les champs obligatoires.';
			return;
		}

		// Validation volume : doit faire partie de /volumes si renseigné
		const selectedVolume = this.form.value.volume ?? null;
		if (selectedVolume != null && !this.volumes.includes(Number(selectedVolume))) {
			this.errorMsg = 'Volume invalide : sélectionne une valeur existante.';
			return;
		}

		const v = this.form.value;

		const payload: UpdateArticleRequest = {
			nomArticle: (v.nomArticle ?? '').toString().trim(),
			prixAchat: v.prixAchat ?? null,
			volume: v.volume ?? null,
			titrage: v.titrage ?? null,
			marqueId: v.marqueId ?? null,
			couleurId: v.couleurId ?? null,
			typeId: v.typeId ?? null,
		};

		this.loading = true;

		this.articleService.updateArticle(this.articleId, payload).subscribe({
			next: (updated) => {
				this.loading = false;
				this.successMsg = 'Article mis à jour avec succès.';
				this.article = updated ?? this.article;
			},
			error: (err) => {
				console.error('updateArticle error', err);
				this.loading = false;
				this.errorMsg = `Erreur API (${err?.status ?? '???'}).`;
			},
		});
	}

	onResetToOriginal(): void {
		if (!this.articleId) return;
		this.loadArticleAndFillForm();
	}
}