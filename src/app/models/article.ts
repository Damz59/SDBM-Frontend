import { Couleur } from './couleur';
import { TypeBiere } from './type-biere';

export interface Article {
	id: number;
	nomArticle?: string;

	titrage?: number | null;
	volume?: number | null;
	prixAchat?: number | null;

	// selon ton backend : soit objets, soit idCouleur/idType
	idCouleur?: Couleur | null;
	idType?: TypeBiere | null;

	// si tu affiches fabricant/pays via marque imbriquée
	idMarque?: {
		idFabricant?: { nomFabricant?: string | null } | null;
		idPays?: { nomPays?: string | null } | null;
	} | null;
}