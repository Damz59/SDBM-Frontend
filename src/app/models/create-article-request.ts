export interface CreateArticleRequest {
	nomArticle: string;
	prixAchat: number;

	volume?: number | null;
	titrage?: number | null;

	marqueId: number;          // obligatoire
	couleurId?: number | null; // optionnel
	typeId?: number | null;    // optionnel
}