// ============================================================
// FiltersComponent
// ============================================================
// Rôle : composant UI qui affiche les listes déroulantes de filtres
// (couleur, type, marque, pays, continent, volume, titrage…)
//
// - Ce composant CHARGE les listes (Couleur/Type/Marque/…)
// - Quand l’utilisateur change un filtre, il ÉMET un événement (@Output)
//   vers le parent (ReadComponent)
// - Le parent décide ensuite d’appeler l’API /search et d’afficher le tableau
// - En plus, ce composant peut recevoir des "options disponibles" (@Input)
//   calculées à partir du résultat courant, pour faire des dropdowns dépendants
//   (cascading filters).
// ============================================================

import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
// Component : déclaration du composant
// OnInit : permet d’utiliser ngOnInit() au chargement
// Input : permet de recevoir des données depuis le parent (ReadComponent)
// Output + EventEmitter : permet d’émettre des événements vers le parent

import { CommonModule } from '@angular/common';
// CommonModule : nécessaire pour *ngIf, *ngFor dans un composant standalone

import { FormsModule } from '@angular/forms';
// FormsModule : nécessaire pour [(ngModel)] sur les <select> / <input>

import { ArticleService } from '../../services/article.service';
// Service d’accès API : fournit getCouleurs(), getTypes(), getPays(), getVolumes(), etc.

import { Couleur } from '../../models/couleur';
import { TypeBiere } from '../../models/type-biere';
import { Fabricant } from '../../models/fabricant';
import { Marque } from '../../models/marque';
import { Pays } from '../../models/pays';
import { Continent } from '../../models/continent';
// Modèles TypeScript correspondant aux données renvoyées par l’API

// ---------------------------------------------------------------------------
// Type AvailableOptions
// ---------------------------------------------------------------------------
// Options "autorisées" (IDs) à afficher dans les selects quand on veut des
// dropdowns dépendants.
//
// Exemple : si le résultat courant ne contient que des articles de marqueId=51,
// alors availableOptions.marqueIds = [51], et la liste "Marque" n’affiche que 51.
//
// IMPORTANT : ce type doit être compatible avec celui côté ReadComponent.
export type AvailableOptions = {
	couleurIds: number[];
	typeIds: number[];
	fabricantIds: number[];
	marqueIds: number[];
	paysIds: number[];
	continentIds: number[];
	volumes: number[];
};

@Component({
	selector: 'app-filters',
	standalone: true,

	// Imports nécessaires dans le template HTML de ce composant
	imports: [CommonModule, FormsModule],

	templateUrl: './filters.component.html',
	styleUrls: ['./filters.component.css'],
})
export class FiltersComponent implements OnInit {
	// =========================================================
	// INPUTS (reçus du parent ReadComponent)
	// =========================================================

	/**
	 * Options possibles calculées à partir du résultat courant (ReadComponent).
	 * - Si null/undefined : on affiche toutes les options (comportement actuel).
	 * - Si défini : on peut filtrer les options affichées dans les selects.
	 *
	 * Résout l’erreur Angular :
	 * "Can't bind to 'availableOptions' since it isn't a known property of 'app-filters'"
	 */
	@Input() availableOptions: AvailableOptions | null = null;

	// =========================================================
	// OUTPUTS (événements envoyés au parent)
	// =========================================================

	/**
	 * Optionnel : si tu as un toggle "activer/désactiver filtres",
	 * le parent peut réagir (ex : recharger tous les articles).
	 */
	@Output() enabledChange = new EventEmitter<boolean>();

	/**
	 * Pour chaque filtre, on émet un ID (ou null si non sélectionné).
	 * Le parent récupère ces valeurs et appelle /api/article/search avec les query params.
	 */
	@Output() couleurSelected = new EventEmitter<number | null>();
	@Output() typeSelected = new EventEmitter<number | null>();
	@Output() fabricantSelected = new EventEmitter<number | null>();
	@Output() marqueSelected = new EventEmitter<number | null>();
	@Output() paysSelected = new EventEmitter<number | null>();
	@Output() continentSelected = new EventEmitter<number | null>();
	@Output() volumeSelected = new EventEmitter<number | null>();
	@Output() titrageMinSelected = new EventEmitter<number | null>();
	@Output() titrageMaxSelected = new EventEmitter<number | null>();

	// =========================================================
	// DONNÉES POUR LES LISTES DÉROULANTES (listes "complètes" venant API)
	// =========================================================

	couleurs: Couleur[] = [];
	types: TypeBiere[] = [];
	fabricants: Fabricant[] = [];
	marques: Marque[] = [];

	/** Liste complète des pays (telle que renvoyée par l’API) */
	paysList: Pays[] = [];

	/**
	 * Liste filtrée affichée dans le select "Pays" selon le continent sélectionné.
	 * (Conservation du nom paysFilterdList pour compatibilité avec ton HTML existant.)
	 */
	paysFilterdList: Pays[] = [];

	continents: Continent[] = [];

	/**
	 * Liste des volumes (en général [33, 75]) renvoyée par l’API
	 * (GET /api/article/volumes).
	 */
	volumes: number[] = [];

	// =========================================================
	// ÉTATS UI
	// =========================================================

	/** true = filtres actifs (si tu as un toggle dans le HTML) */
	enabled = true;

	/** true = chargement des listes (couleurs/types/...) en cours */
	loadingLists = false;

	/** message d’erreur simple, affichable dans le composant */
	errorMsg = '';

	// =========================================================
	// VALEURS SÉLECTIONNÉES (ngModel)
	// =========================================================

	// Ces propriétés sont liées aux <select> / <input> du template via [(ngModel)]
	selectedCouleurId: number | null = null;
	selectedTypeId: number | null = null;
	selectedFabricantId: number | null = null;
	selectedMarqueId: number | null = null;

	selectedPaysId: number | null = null;
	selectedContinentId: number | null = null;

	selectedVolume: number | null = null;

	selectedTitrageMin: number | null = null;
	selectedTitrageMax: number | null = null;

	// =========================================================
	// ANTI-BOUCLE de synchro Pays -> Continent -> reset Pays
	// =========================================================

	/**
	 * Quand on choisit un pays, on auto-positionne le continent.
	 * Mais on ne veut pas que onContinentChange() reset le pays dans ce cas.
	 */
	private syncingFromPays = false;

	constructor(private articleService: ArticleService) {
		// Injection du service API
	}

	// =========================================================
	// LIFECYCLE
	// =========================================================

	ngOnInit(): void {
		// Au chargement du composant : on récupère toutes les listes
		this.loadAllLists();
	}

	// =========================================================
	// ENABLED / RESET
	// =========================================================

	/**
	 * Appelé par le toggle "enabled" (si présent dans ton HTML).
	 * - On informe le parent (enabledChange)
	 * - Si on désactive : reset complet
	 */
	onEnabledToggle(): void {
		this.enabledChange.emit(this.enabled);

		if (!this.enabled) {
			this.resetAll();
		}
	}

	/**
	 * Remet à zéro toutes les sélections + remet la liste pays complète
	 * + émet des null vers le parent (pour qu’il supprime les query params).
	 */
	resetAll(): void {
		this.selectedCouleurId = null;
		this.selectedTypeId = null;
		this.selectedFabricantId = null;
		this.selectedMarqueId = null;

		this.selectedPaysId = null;
		this.selectedContinentId = null;

		this.selectedVolume = null;

		this.selectedTitrageMin = null;
		this.selectedTitrageMax = null;

		// On remet la liste pays complète
		this.paysFilterdList = [...this.paysList];

		// On notifie le parent que tous les filtres sont "vides"
		this.couleurSelected.emit(null);
		this.typeSelected.emit(null);
		this.fabricantSelected.emit(null);
		this.marqueSelected.emit(null);
		this.paysSelected.emit(null);
		this.continentSelected.emit(null);
		this.volumeSelected.emit(null);
		this.titrageMinSelected.emit(null);
		this.titrageMaxSelected.emit(null);
	}

	// =========================================================
	// CHARGEMENT DES LISTES
	// =========================================================

	/**
	 * Charge toutes les listes depuis l’API.
	 *
	 * NOTE : ta version fait des subscribe séparés + un setTimeout.
	 * Ça marche en dev, mais ce n'est pas une "attente réelle".
	 * (La version propre serait forkJoin).
	 */
	loadAllLists(): void {
		this.loadingLists = true;
		this.errorMsg = '';

		// --- Couleurs ---
		this.articleService.getCouleurs().subscribe({
			next: (data) => (this.couleurs = data ?? []),
			error: () => (this.errorMsg = 'Erreur chargement couleurs'),
		});

		// --- Types ---
		this.articleService.getTypes().subscribe({
			next: (data) => (this.types = data ?? []),
			error: () => (this.errorMsg = 'Erreur chargement types'),
		});

		// --- Fabricants ---
		this.articleService.getFabricants().subscribe({
			next: (data) => (this.fabricants = data ?? []),
			error: () => (this.errorMsg = 'Erreur chargement fabricants'),
		});

		// --- Marques ---
		this.articleService.getMarques().subscribe({
			next: (data) => (this.marques = data ?? []),
			error: () => (this.errorMsg = 'Erreur chargement marques'),
		});

		// --- Pays ---
		this.articleService.getPays().subscribe({
			next: (data) => {
				this.paysList = data ?? [];

				// Par défaut on affiche tout
				this.paysFilterdList = [...this.paysList];

				// Si un continent est déjà sélectionné, on applique le filtre
				this.applyPaysFilter();
			},
			error: () => (this.errorMsg = 'Erreur chargement pays'),
		});

		// --- Continents ---
		this.articleService.getContinents().subscribe({
			next: (data) => (this.continents = data ?? []),
			error: () => (this.errorMsg = 'Erreur chargement continents'),
		});

		// --- Volumes ---
		this.articleService.getVolumes().subscribe({
			next: (data) => (this.volumes = data ?? []),
			error: () => (this.errorMsg = 'Erreur chargement volumes'),
		});

		// Démo/dev : couper le loading après 300ms
		setTimeout(() => {
			this.loadingLists = false;
		}, 300);
	}

	// =========================================================
	// FILTRAGE PAYS PAR CONTINENT
	// =========================================================

	/**
	 * Met à jour paysFilterdList selon le continent choisi.
	 * Hypothèse : Pays contient un objet continent avec un id : p.continent?.id
	 */
	private applyPaysFilter(): void {
		// Si pas de continent sélectionné => liste complète
		if (!this.selectedContinentId) {
			this.paysFilterdList = [...this.paysList];
			return;
		}

		// Sinon => filtrage sur le continent
		this.paysFilterdList = this.paysList.filter(
			(p) => p.continent?.id === this.selectedContinentId,
		);
	}

	// =========================================================
	// HANDLERS (change) : appelés depuis le HTML
	// =========================================================

	onCouleurChange(value: string | number | null | undefined): void {
		this.selectedCouleurId = this.toNumberOrNull(value);
		this.couleurSelected.emit(this.selectedCouleurId);
	}

	onTypeChange(value: string | number | null | undefined): void {
		this.selectedTypeId = this.toNumberOrNull(value);
		this.typeSelected.emit(this.selectedTypeId);
	}

	onFabricantChange(value: string | number | null | undefined): void {
		this.selectedFabricantId = this.toNumberOrNull(value);
		this.fabricantSelected.emit(this.selectedFabricantId);
	}

	onMarqueChange(value: string | number | null | undefined): void {
		this.selectedMarqueId = this.toNumberOrNull(value);
		this.marqueSelected.emit(this.selectedMarqueId);
	}

	/**
	 * Quand l’utilisateur choisit un pays :
	 * - on émet paysSelected
	 * - on synchronise le continent automatiquement si possible
	 * - on filtre la liste de pays pour rester cohérent
	 */
	onPaysChange(value: string | number | null | undefined): void {
		this.selectedPaysId = this.toNumberOrNull(value);
		this.paysSelected.emit(this.selectedPaysId);

		// Si aucun pays => on ne touche pas au continent
		if (!this.selectedPaysId) return;

		// Trouver le pays sélectionné dans la liste complète
		const selectedPays = this.paysList.find((p) => p.id === this.selectedPaysId);
		const continentIdFromPays = selectedPays?.continent?.id ?? null;
		if (!continentIdFromPays) return;

		// Empêche le reset pays lors de la synchro continent
		this.syncingFromPays = true;

		this.selectedContinentId = continentIdFromPays;
		this.continentSelected.emit(this.selectedContinentId);

		// Appliquer le filtre pays selon le continent
		this.applyPaysFilter();

		this.syncingFromPays = false;
	}

	/**
	 * Quand l’utilisateur choisit un continent :
	 * - on émet continentSelected
	 * - on filtre la liste des pays affichés
	 * - si c’est un choix manuel, on reset le pays (sinon incohérence)
	 */
	onContinentChange(value: string | number | null | undefined): void {
		this.selectedContinentId = this.toNumberOrNull(value);
		this.continentSelected.emit(this.selectedContinentId);

		// Filtrer la liste des pays
		this.applyPaysFilter();

		// Si le continent a été auto-positionné depuis un choix de pays : ne pas reset
		if (this.syncingFromPays) return;

		// Choix manuel => reset pays
		this.selectedPaysId = null;
		this.paysSelected.emit(null);
	}

	onVolumeChange(value: string | number | null | undefined): void {
		this.selectedVolume = this.toNumberOrNull(value);
		this.volumeSelected.emit(this.selectedVolume);
	}

	onTitrageMinChange(value: string | number | null | undefined): void {
		this.selectedTitrageMin = this.toNumberOrNull(value);
		this.titrageMinSelected.emit(this.selectedTitrageMin);
	}

	onTitrageMaxChange(value: string | number | null | undefined): void {
		this.selectedTitrageMax = this.toNumberOrNull(value);
		this.titrageMaxSelected.emit(this.selectedTitrageMax);
	}

	// =========================================================
	// Dropdowns dépendants : filtrage d'affichage via availableOptions
	// =========================================================

	/**
	 * Vérifie si un id est autorisé par availableOptions.
	 * - Si availableOptions == null => on autorise tout
	 */
	private isAllowed(kind: keyof AvailableOptions, id: number | null | undefined): boolean {
		if (id == null) return false;
		if (!this.availableOptions) return true;
		return (this.availableOptions[kind] ?? []).includes(id);
	}

	/**
	 * Getters "prêts pour le select".
	 * -> Si tu veux que tes listes déroulantes se mettent à jour,
	 *    il faudra utiliser ces getters dans le HTML :
	 *    ex: *ngFor="let c of couleursForSelect"
	 */
	get couleursForSelect(): Couleur[] {
		// (c as any).id : au cas où ton modèle n’est pas strict sur "id"
		return this.couleurs.filter((c) => this.isAllowed('couleurIds', (c as any).id));
	}

	get typesForSelect(): TypeBiere[] {
		return this.types.filter((t) => this.isAllowed('typeIds', (t as any).id));
	}

	get fabricantsForSelect(): Fabricant[] {
		return this.fabricants.filter((f) => this.isAllowed('fabricantIds', (f as any).id));
	}

	get marquesForSelect(): Marque[] {
		return this.marques.filter((m) => this.isAllowed('marqueIds', (m as any).id));
	}

	get continentsForSelect(): Continent[] {
		// 1) on part des pays visibles (déjà filtrés par availableOptions + continent choisi)
		const paysVisibles = this.paysForSelect;

		// 2) on récupère les IDs continents liés à ces pays
		const continentIds = new Set<number>(
			paysVisibles
				.map(p => p.continent?.id)   // ou p.continent.id selon ton modèle
				.filter((id): id is number => typeof id === 'number')
		);

		// 3) on filtre la liste complète des continents
		return this.continents.filter((c: Continent) => continentIds.has(c.id));
	}

	get paysForSelect(): Pays[] {
		// Double filtrage :
		// 1) par continent (paysFilterdList)
		// 2) par availableOptions.paysIds si fourni
		return this.paysFilterdList.filter((p) => this.isAllowed('paysIds', (p as any).id));
	}

	get volumesForSelect(): number[] {
		if (!this.availableOptions) return this.volumes;
		return this.volumes.filter((v) => this.availableOptions!.volumes.includes(v));
	}

	// =========================================================
	// UTILS
	// =========================================================

	/**
	 * Convertit une valeur provenant d’un <select> (souvent string)
	 * en number, ou null si vide/invalide.
	 */
	private toNumberOrNull(value: unknown): number | null {
		if (value === null || value === undefined || value === '') return null;
		const n = Number(value);
		return Number.isFinite(n) ? n : null;
	}
}