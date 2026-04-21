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
// Service qui fait les appels HTTP vers l’API Spring Boot (getAll, search, etc.)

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
 * - Ce type ne contient PAS les objets (Couleur, Type, Marque),
 *   mais uniquement leurs IDs possibles.
 * - Le but : quand on a un résultat d'articles filtrés,
 *   on recalcule quels IDs existent réellement dans ce résultat.
 * - Ensuite FiltersComponent n’affiche que ces options (filtres dépendants).
 *
 * Exemple :
 * - Si le résultat courant contient seulement des articles volume 33,
 *   volumes = [33] => la liste volume n’affiche plus 75.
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
  selector: 'app-read', // nom de la balise HTML utilisée : <app-read></app-read>
  standalone: true, // composant standalone (pas besoin de module Angular)
  imports: [
    CommonModule, // pour ngIf/ngFor
    FiltersComponent, // pour <app-filters>
    RechercheByIdComponent, // pour <app-recherche-by-id>
    HeaderComponent, // pour <app-header>
    FooterComponent, // pour <app-footer>
  ],
  templateUrl: './read.component.html', // HTML associé au composant
})
export class ReadComponent implements OnInit {
  // ------------------------------
  // Données à afficher
  // ------------------------------
  articles: Article[] = [];
  // Liste d’articles affichée dans le tableau

  // ------------------------------
  // Etat d'UI (chargement / erreurs)
  // ------------------------------
  loading = false; // true = on affiche un loader / on désactive des boutons
  errorMsg: string | null = null; // message d'erreur général si l'appel API échoue

  // Erreur dédiée à la validation du titrage (min/max)
  titrageErrorMsg = '';

  // ------------------------------
  // Filtres sélectionnés (state du parent)
  // ------------------------------
  // On garde les IDs sélectionnés ici, car c’est ReadComponent
  // qui déclenche les recherches (search) et affiche le résultat.
  selectedCouleurId: number | null = null;
  selectedTypeId: number | null = null;
  selectedFabricantId: number | null = null;
  selectedMarqueId: number | null = null;
  selectedVolume: number | null = null;
  selectedPaysId: number | null = null;
  selectedContinentId: number | null = null;

  // Titrage (filtre numérique)
  selectedTitrageMin: number | null = null;
  selectedTitrageMax: number | null = null;

  // ---------------------------------------------------------------------------
  // Options dépendantes (dropdowns recalculés selon le résultat courant)
  // ---------------------------------------------------------------------------
  /**
   * Options disponibles calculées à partir du résultat courant.
   *
   * - Après chaque recherche (loadAll ou search),
   *   on recalcule "quelles valeurs existent encore" dans la liste d’articles.
   * - FiltersComponent doit utiliser ça pour construire ses dropdowns dépendants.
   *
   * Exemple dans ton HTML :
   * <app-filters [availableOptions]="availableOptions" ...></app-filters>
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
  // articleService = instance injectée automatiquement (Angular DI)

  // ------------------------------
  // Cycle de vie : appelé au chargement
  // ------------------------------
  ngOnInit(): void {
    // Au démarrage : on affiche tout (sans filtres)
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
      // Réussite HTTP
      next: (data: Article[]) => {
        this.articles = data ?? [];

        // IMPORTANT : on calcule les options possibles à partir de ce résultat
        // => dropdowns deviennent cohérents avec le jeu de données courant
        this.availableOptions = this.computeAvailableOptionsFromArticles(
          this.articles,
        );

        this.loading = false;
      },
      // Erreur HTTP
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
    // reset erreur titrage à chaque refresh
    this.titrageErrorMsg = '';

    // Validation : min <= max (si les 2 sont remplis)
    if (
      this.selectedTitrageMin != null &&
      this.selectedTitrageMax != null &&
      this.selectedTitrageMin > this.selectedTitrageMax
    ) {
      this.titrageErrorMsg =
        'Titrage min doit être inférieur ou égal à Titrage max.';
      // Tant que c'est invalide, on n'appelle pas l'API
      return;
    }

    this.loading = true;
    this.errorMsg = null;

    this.articleService
      .search({
        // On envoie tous les filtres d’un coup (filtrage progressif)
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

          // 1) recalcul des dropdowns dépendants à partir du nouveau résultat
          this.availableOptions = this.computeAvailableOptionsFromArticles(
            this.articles,
          );

          // 2) si un filtre sélectionné n’existe plus dans le résultat, on le retire
          //    (sinon tu peux te retrouver dans un état “bloqué”)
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
      this.loadAll(); // recharge tout
      return;
    }

    this.errorMsg = null;
    this.loading = false;

    // On remplace la liste par un tableau contenant un seul article
    this.articles = [article];

    // Et on recalcule les options possibles (forcément limitées à cet article)
    this.availableOptions = this.computeAvailableOptionsFromArticles(
      this.articles,
    );
  }

  // ---------------------------------------------------------------------------
  // Handlers : événements venant de <app-filters>
  // Chaque handler met à jour un filtre puis relance la recherche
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
  // Dropdowns dépendants : calculer les valeurs possibles à partir des articles
  // ---------------------------------------------------------------------------
  private computeAvailableOptionsFromArticles(
    articles: Article[],
  ): AvailableOptions {
    // Set = structure qui empêche les doublons automatiquement
    const couleurIds = new Set<number>();
    const typeIds = new Set<number>();
    const fabricantIds = new Set<number>();
    const marqueIds = new Set<number>();
    const paysIds = new Set<number>();
    const continentIds = new Set<number>();
    const volumes = new Set<number>();

    for (const a of articles) {
      /**
       * Ici on lit des chemins “possibles” selon ta structure JSON réelle.
       * - (a as any) => permet d’éviter une erreur TypeScript si Article ne contient pas encore ces champs.
       * - ?? => "si null/undefined alors alternative"
       */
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

    // On convertit les Set en tableaux + tri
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
  /**
   * Exemple :
   * - Tu avais choisi "Couleur = Blonde"
   * - Tu changes "Marque"
   * - Dans le nouveau résultat, aucune blonde n’existe
   * => on remet selectedCouleurId à null automatiquement
   */
  private cleanInvalidSelections(): void {
    if (
      this.selectedCouleurId != null &&
      !this.availableOptions.couleurIds.includes(this.selectedCouleurId)
    ) {
      this.selectedCouleurId = null;
    }

    if (
      this.selectedTypeId != null &&
      !this.availableOptions.typeIds.includes(this.selectedTypeId)
    ) {
      this.selectedTypeId = null;
    }

    if (
      this.selectedFabricantId != null &&
      !this.availableOptions.fabricantIds.includes(this.selectedFabricantId)
    ) {
      this.selectedFabricantId = null;
    }

    if (
      this.selectedMarqueId != null &&
      !this.availableOptions.marqueIds.includes(this.selectedMarqueId)
    ) {
      this.selectedMarqueId = null;
    }

    if (
      this.selectedPaysId != null &&
      !this.availableOptions.paysIds.includes(this.selectedPaysId)
    ) {
      this.selectedPaysId = null;
    }

    if (
      this.selectedContinentId != null &&
      !this.availableOptions.continentIds.includes(this.selectedContinentId)
    ) {
      this.selectedContinentId = null;
    }

    if (
      this.selectedVolume != null &&
      !this.availableOptions.volumes.includes(this.selectedVolume)
    ) {
      this.selectedVolume = null;
    }
  }
}
