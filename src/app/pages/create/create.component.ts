import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ReactiveFormsModule,
  FormControl,
  FormGroup,
  Validators,
} from '@angular/forms';
import { RouterModule, Router } from '@angular/router';

import { HeaderComponent } from '../../layout/header/header.component';
import { FooterComponent } from '../../layout/footer/footer.component';

import { ArticleService } from '../../services/article.service';
import { Marque } from '../../models/marque';
import { Couleur } from '../../models/couleur';
import { TypeBiere } from '../../models/type-biere';
import { CreateArticleRequest } from '../../models/create-article-request';

@Component({
  selector: 'app-create',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,
    HeaderComponent,
    FooterComponent,
  ],
  templateUrl: './create.component.html',
  styleUrls: ['./create.component.css'],
})
export class CreateComponent implements OnInit {
  loading = false;
  errorMsg: string | null = null;
  successMsg: string | null = null;

  marques: Marque[] = [];
  couleurs: Couleur[] = [];
  types: TypeBiere[] = [];

  form = new FormGroup({
    nomArticle: new FormControl('', [
      Validators.required,
      Validators.maxLength(60),
    ]),
    prixAchat: new FormControl<number | null>(null, [
      Validators.required,
      Validators.min(0),
    ]),
    volume: new FormControl<number | null>(null),
    titrage: new FormControl<number | null>(null),

    // IDs
    marqueId: new FormControl<number | null>(null, [Validators.required]),
    couleurId: new FormControl<number | null>(null),
    typeId: new FormControl<number | null>(null),
  });

  constructor(
    private articleService: ArticleService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    // Chargement des listes déroulantes
    this.articleService.getMarques().subscribe({
      next: (data) => (this.marques = data ?? []),
      error: (err) => console.error('getMarques error', err),
    });
    this.articleService.getCouleurs().subscribe({
      next: (data) => (this.couleurs = data ?? []),
      error: (err) => console.error('getCouleurs error', err),
    });
    this.articleService.getTypes().subscribe({
      next: (data) => (this.types = data ?? []),
      error: (err) => console.error('getTypes error', err),
    });
  }

  onSubmit(): void {
    this.errorMsg = null;
    this.successMsg = null;

    if (this.form.invalid) {
      this.errorMsg = 'Formulaire invalide : vérifie les champs obligatoires.';
      return;
    }

    const v = this.form.value;

    const payload: CreateArticleRequest = {
      nomArticle: String(v.nomArticle ?? '').trim(),
      prixAchat: Number(v.prixAchat),
      volume: v.volume ?? null,
      titrage: v.titrage ?? null,
      marqueId: Number(v.marqueId),
      couleurId: v.couleurId ?? null,
      typeId: v.typeId ?? null,
    };

    this.loading = true;
    this.articleService.createArticle(payload).subscribe({
      next: () => {
        this.loading = false;
        this.successMsg = 'Article créé avec succès.';
        this.form.reset();
        // Optionnel : rediriger vers la liste
        // this.router.navigateByUrl('/read');
      },
      error: (err) => {
        console.error('createArticle error', err);
        this.loading = false;
        this.errorMsg = `Erreur API (${err?.status ?? '???'}).`;
      },
    });
  }
}
