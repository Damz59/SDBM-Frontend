// ------------------------------
// Imports Angular (framework)
// ------------------------------
import { Component, OnInit } from '@angular/core';
// Component = permet de déclarer un composant Angular
// OnInit = interface pour utiliser ngOnInit() (code exécuté au chargement)

import { CommonModule } from '@angular/common';
// CommonModule = contient les directives Angular de base (ngIf, ngFor, etc.)
// Obligatoire quand tu fais un composant "standalone" qui utilise *ngIf / *ngFor

// ------------------------------
// Imports "métier" (ton projet)
// ------------------------------
import { ArticleService } from '../../services/article.service';
// Service qui fait les appels HTTP vers l’API Spring Boot (getAll, search, delete...)
import { Article } from '../../models/article';
// Interface / type TypeScript représentant la structure d’un Article (bière)

// ------------------------------
// Imports composants UI (affichage)
// ------------------------------
import { FiltersComponent } from '../../components/filters/filters.component';
// Composant qui affiche les filtres (select couleur/type/marque, etc.)
import { RechercheByIdComponent } from '../../components/recherche-by-id/recherche-by-id.component';
// Composant de recherche directe d’un article par ID

import { HeaderComponent } from '../../layout/header/header.component';
import { FooterComponent } from '../../layout/footer/footer.component';
// Composants de layout (en-tête et pied de page)

// ---------------------------------------------------------------------------
// Type AvailableOptions : "ce qui est possible" après filtrage
// ---------------------------------------------------------------------------
/**
 * Options affichées dans les listes déroulantes (dropdowns).
 *
 * IMPORTANT :
 * - Ce type ne contient PAS les objets (Couleur, Type, Marque), mais uniquement leurs IDs possibles.
 * - Le but : quand on a un résultat d'articles filtrés, on recalcule quels IDs existent réellement.
 * - Ensuite FiltersComponent n’affiche que ces options (filtres dépendants).
 */
type AvailableOptions = {
  couleurIds: number[]; // IDs de couleurs possibles dans le résultat courant
  typeIds: number[]; // IDs de types possibles dans le résultat courant
  fabricantIds: number[]; // IDs de fabricants possibles dans le résultat courant
  marqueIds: number[]; // IDs de marques possibles dans le résultat courant
  paysIds: number[]; // IDs de pays possibles dans le résultat courant
  continentIds: number[]; // IDs de continents possibles dans le résultat courant
  volumes: number[]; // volumes possibles dans le résultat courant (33, 75, ...)
};

// ---------------------------------------------------------------------------
// Décorateur @Component : "fiche d'identité" du composant Angular
// ---------------------------------------------------------------------------
@Component({
  selector: 'app-delete',
  standalone: true,
  imports: [
    CommonModule,
    FiltersComponent,
    RechercheByIdComponent,
    HeaderComponent,
    FooterComponent,
  ],
  templateUrl: './delete.component.html',
})
export class DeleteComponent implements OnInit {
  // ------------------------------
  // Données à afficher
  // ------------------------------
  articles: Article[] = [];

  // ------------------------------
  // Etat d'UI (chargement / erreurs)
  // ------------------------------
  loading = false;
  errorMsg: string | null = null;
  titrageErrorMsg = '';

  // ------------------------------
  // Filtres sélectionnés (state du parent)
  // ------------------------------
  selectedCouleurId: number | null = null;
  selectedTypeId: number | null = null;
  selectedFabricantId: number | null = null;
  selectedMarqueId: number | null = null;
  selectedVolume: number | null = null;
  selectedPaysId: number | null = null;
  selectedContinentId: number | null = null;
  selectedTitrageMin: number | null = null;
  selectedTitrageMax: number | null = null;

  /**
   * Options disponibles calculées à partir du résultat courant.
   *
   * - Après chaque recherche (loadAll ou search), on recalcule "quelles valeurs existent encore".
   * - FiltersComponent doit utiliser ça pour construire ses dropdowns dépendants.
   */
  availableOptions: AvailableOptions = {
    couleurIds: [],
    typeIds: [],
    fabricantIds: [],
    marqueIds: [],
    paysIds: [],
    continentIds: [],
    volumes: [],
  };

  // ------------------------------
  // Injection du service (DI)
  // ------------------------------
  constructor(private articleService: ArticleService) {}

  // ------------------------------
  // Cycle de vie : appelé au chargement
  // ------------------------------
  ngOnInit(): void {
    this.loadAll();
  }

  // ---------------------------------------------------------------------------
  // loadAll : récupère tous les articles (GET /api/article/all)
  // ---------------------------------------------------------------------------
  private loadAll(): void {
    this.loading = true;
    this.errorMsg = null;
    this.titrageErrorMsg = '';

    this.articleService.getAll().subscribe({
      next: (data: Article[]) => {
        this.articles = data ?? [];
        this.availableOptions = this.computeAvailableOptionsFromArticles(this.articles);
        this.loading = false;
      },
      error: (err: unknown) => {
        this.loading = false;
        this.errorMsg = 'Erreur chargement articles';
        console.error(err);
      },
    });
  }

  // ---------------------------------------------------------------------------
  // reloadWithFilters : relance une recherche avec tous les filtres choisis
  // ---------------------------------------------------------------------------
  private reloadWithFilters(): void {
    this.titrageErrorMsg = '';

    // Validation : min <= max (si les 2 sont remplis)
    if (
      this.selectedTitrageMin != null &&
      this.selectedTitrageMax != null &&
      this.selectedTitrageMin > this.selectedTitrageMax
    ) {
      this.titrageErrorMsg = 'Titrage min doit être inférieur ou égal à Titrage max.';
      return;
    }

    this.loading = true;
    this.errorMsg = null;

    this.articleService
      .search({
        couleurId: this.selectedCouleurId,
        typeId: this.selectedTypeId,
        fabricantId: this.selectedFabricantId,
        marqueId: this.selectedMarqueId,
        paysId: this.selectedPaysId,
        continentId: this.selectedContinentId,
        volume: this.selectedVolume,
        titrageMin: this.selectedTitrageMin,
        titrageMax: this.selectedTitrageMax,
      })
      .subscribe({
        next: (data: Article[]) => {
          this.articles = data ?? [];
          this.availableOptions = this.computeAvailableOptionsFromArticles(this.articles);
          this.cleanInvalidSelections();
          this.loading = false;
        },
        error: (err: unknown) => {
          this.loading = false;
          this.errorMsg = 'Erreur API /search';
          console.error(err);
        },
      });
  }

  // ---------------------------------------------------------------------------
  // Recherche par ID : affiche 1 article ou recharge tout si null
  // ---------------------------------------------------------------------------
  onArticleFound(article: Article | null): void {
    if (article == null) {
      this.loadAll();
      return;
    }

    this.errorMsg = null;
    this.loading = false;
    this.articles = [article];
    this.availableOptions = this.computeAvailableOptionsFromArticles(this.articles);
  }

  // ---------------------------------------------------------------------------
  // Handlers : événements venant de <app-filters>
  // ---------------------------------------------------------------------------
  onCouleurSelected(id: number | null): void {
    this.selectedCouleurId = id;
    this.reloadWithFilters();
  }
  onTypeSelected(id: number | null): void {
    this.selectedTypeId = id;
    this.reloadWithFilters();
  }
  onFabricantSelected(id: number | null): void {
    this.selectedFabricantId = id;
    this.reloadWithFilters();
  }
  onMarqueSelected(id: number | null): void {
    this.selectedMarqueId = id;
    this.reloadWithFilters();
  }
  onVolumeSelected(volume: number | null): void {
    this.selectedVolume = volume;
    this.reloadWithFilters();
  }
  onPaysSelected(id: number | null): void {
    this.selectedPaysId = id;
    this.reloadWithFilters();
  }
  onContinentSelected(id: number | null): void {
    this.selectedContinentId = id;
    this.reloadWithFilters();
  }
  onTitrageMinSelected(value: number | null): void {
    this.selectedTitrageMin = value;
    this.reloadWithFilters();
  }
  onTitrageMaxSelected(value: number | null): void {
    this.selectedTitrageMax = value;
    this.reloadWithFilters();
  }

  // ---------------------------------------------------------------------------
  // DELETE : suppression d’un article
  // ---------------------------------------------------------------------------
  onDelete(id: number): void {
    if (!id) return;
    if (!confirm(`Supprimer l'article #${id} ?`)) return;

    this.loading = true;
    this.errorMsg = null;

    this.articleService.deleteArticle(id).subscribe({
      next: () => {
        this.loading = false;
        this.loadAll();
      },
      error: (err: unknown) => {
        console.error('deleteArticle error', err);
        this.loading = false;
        this.errorMsg = 'Erreur suppression';
      },
    });
  }

  // ---------------------------------------------------------------------------
  // Dropdowns dépendants : calculer les valeurs possibles à partir des articles
  // ---------------------------------------------------------------------------
  private computeAvailableOptionsFromArticles(articles: Article[]): AvailableOptions {
    const couleurIds = new Set<number>();
    const typeIds = new Set<number>();
    const fabricantIds = new Set<number>();
    const marqueIds = new Set<number>();
    const paysIds = new Set<number>();
    const continentIds = new Set<number>();
    const volumes = new Set<number>();

    for (const a of articles) {
      // Selon ta structure JSON réelle : objets imbriqués ou champs idCouleur/idType...
      const cId = (a as any)?.couleur?.id ?? (a as any)?.idCouleur?.id;
      if (typeof cId === 'number') couleurIds.add(cId);

      const tId = (a as any)?.typebiere?.id ?? (a as any)?.idType?.id;
      if (typeof tId === 'number') typeIds.add(tId);

      const mId = (a as any)?.marque?.id ?? (a as any)?.idMarque?.id;
      if (typeof mId === 'number') marqueIds.add(mId);

      const fId =
        (a as any)?.fabricant?.id ??
        (a as any)?.idMarque?.idFabricant?.id ??
        (a as any)?.idMarque?.fabricant?.id;
      if (typeof fId === 'number') fabricantIds.add(fId);

      const pId =
        (a as any)?.pays?.id ??
        (a as any)?.idMarque?.idPays?.id ??
        (a as any)?.idMarque?.pays?.id;
      if (typeof pId === 'number') paysIds.add(pId);

      const contId =
        (a as any)?.continent?.id ??
        (a as any)?.idMarque?.idPays?.continent?.id ??
        (a as any)?.idMarque?.pays?.continent?.id;
      if (typeof contId === 'number') continentIds.add(contId);

      const vol = (a as any)?.volume;
      if (typeof vol === 'number') volumes.add(vol);
    }

    return {
      couleurIds: [...couleurIds].sort((x, y) => x - y),
      typeIds: [...typeIds].sort((x, y) => x - y),
      fabricantIds: [...fabricantIds].sort((x, y) => x - y),
      marqueIds: [...marqueIds].sort((x, y) => x - y),
      paysIds: [...paysIds].sort((x, y) => x - y),
      continentIds: [...continentIds].sort((x, y) => x - y),
      volumes: [...volumes].sort((x, y) => x - y),
    };
  }

  // ---------------------------------------------------------------------------
  // Si un filtre n’est plus possible, on le remet à null
  // ---------------------------------------------------------------------------
  private cleanInvalidSelections(): void {
    if (this.selectedCouleurId != null && !this.availableOptions.couleurIds.includes(this.selectedCouleurId)) {
      this.selectedCouleurId = null;
    }
    if (this.selectedTypeId != null && !this.availableOptions.typeIds.includes(this.selectedTypeId)) {
      this.selectedTypeId = null;
    }
    if (this.selectedFabricantId != null && !this.availableOptions.fabricantIds.includes(this.selectedFabricantId)) {
      this.selectedFabricantId = null;
    }
    if (this.selectedMarqueId != null && !this.availableOptions.marqueIds.includes(this.selectedMarqueId)) {
      this.selectedMarqueId = null;
    }
    if (this.selectedPaysId != null && !this.availableOptions.paysIds.includes(this.selectedPaysId)) {
      this.selectedPaysId = null;
    }
    if (this.selectedContinentId != null && !this.availableOptions.continentIds.includes(this.selectedContinentId)) {
      this.selectedContinentId = null;
    }
    if (this.selectedVolume != null && !this.availableOptions.volumes.includes(this.selectedVolume)) {
      this.selectedVolume = null;
    }
  }
}