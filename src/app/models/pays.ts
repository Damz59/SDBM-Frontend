import { Continent } from './continent';

export interface Pays {
	id: number;

	nom?: string;

	continent?: Continent | null;
}