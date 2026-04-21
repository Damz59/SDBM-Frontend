export interface Marque {
	id: number;

	nomMarque?: string;
	NomMarque?: string;

	// si tu renvoies MarqueDto (aplati)
	idPays?: number | null;
	nomPays?: string | null;

	idFabricant?: number | null;
	nomFabricant?: string | null;
}