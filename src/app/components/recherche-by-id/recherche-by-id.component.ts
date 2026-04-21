import { Component, EventEmitter, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Article } from '../../models/article';
import { ArticleService } from '../../services/article.service';

@Component({
	selector: 'app-recherche-by-id',
	standalone: true,
	imports: [CommonModule, ReactiveFormsModule],
	templateUrl: './recherche-by-id.component.html',
	styleUrls: ['./recherche-by-id.component.css'],
})

export class RechercheByIdComponent {
	idChamps = new FormControl('');
	loading = false;
	errorMsg: string | null = null;

	@Output() articleFound = new EventEmitter<Article | null>();

	constructor(private articleService: ArticleService) {}

	recupererId(): void {
		this.errorMsg = null;

		const raw = (this.idChamps.value ?? '').toString().trim();
		const id = Number(raw);

		// validation stricte
		if (!raw || !Number.isFinite(id) || id <= 0) {
		this.errorMsg = 'Veuillez saisir un ID numérique valide (ex: 1, 2, 3...).';
		this.articleFound.emit(null);
		return;
		}

		this.loading = true;

		// IMPORTANT : assure-toi que ArticleService.getById(id) appelle bien /api/article/{id}
		this.articleService.getById(id).subscribe({
		next: (data) => {
			this.loading = false;
			this.errorMsg = null;
			this.articleFound.emit(data ?? null);
		},
		error: (err) => {
			console.error('getById error', err);
			this.loading = false;

			// Angular HttpErrorResponse => err.status
			if (err?.status === 404) {
			this.errorMsg = `Aucun article trouvé pour l'ID ${id}.`;
			} else if (err?.status === 0) {
			this.errorMsg =
				`API injoignable (CORS, serveur arrêté, mauvais port, etc.). ` +
				`Vérifie http://localhost:8080/api/article/id/${id}`;
			} else {
			this.errorMsg = `Erreur API (${err?.status ?? '???'}).`;
			}

			this.articleFound.emit(null);
		},
		});
	}

	afficherTout(): void {
		this.errorMsg = null;
		this.idChamps.setValue('');
		this.articleFound.emit(null);
	}
}