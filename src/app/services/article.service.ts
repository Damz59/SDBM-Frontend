import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { Article } from '../models/article';
import { Couleur } from '../models/couleur';
import { TypeBiere } from '../models/type-biere';
import { Fabricant } from '../models/fabricant';
import { Marque } from '../models/marque';
import { Pays } from '../models/pays';
import { Continent } from '../models/continent';

// ✅ Import correct (attention aux erreurs de chemin / casse)
import { CreateArticleRequest } from '../models/create-article-request';
import { UpdateArticleRequest } from '../models/update-article-request';

@Injectable({
  providedIn: 'root',
})
export class ArticleService {
  private readonly baseUrl = 'http://localhost:8080';

  constructor(private http: HttpClient) {}

  // ----------------------------
  // Articles
  // ----------------------------

  createArticle(payload: CreateArticleRequest): Observable<Article> {
    return this.http.post<Article>(
      `${this.baseUrl}/api/article/create`,
      payload,
    );
  }

  /**
   * Supprime un article (bière) par son ID.
   *
   * Rôle : implémenter l’opération DELETE du CRUD côté front.
   * Fonctionnement : envoie une requête HTTP DELETE vers le backend.
   * Retour attendu : 204 No Content (Observable<void>).
   */
  deleteArticle(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/api/article/delete/${id}`);
  }

  /**
   * Met à jour un article (bière).
   *
   * Base URL : /api/article
   * Endpoint : PUT /update/{id}
   */
  updateArticle(id: number, payload: UpdateArticleRequest): Observable<Article> {
    return this.http.put<Article>(`${this.baseUrl}/api/article/update/${id}`, payload);
  }

  getAll(): Observable<Article[]> {
    return this.http.get<Article[]>(`${this.baseUrl}/api/article/all`);
  }

  getById(id: number) {
    return this.http.get<Article>(`${this.baseUrl}/api/article/id/${id}`);
  }

  /**
   * Endpoint multi-filtres :
   * GET /api/article/search?couleurId=...&typeId=...&volume=...&titrageMin=...&titrageMax=...&fabricantId=...
   *
   * - Si un param est null => on ne l'envoie pas.
   * - Si tous sont null => renvoie tout.
   */

  search(filters?: {
    couleurId?: number | null;
    typeId?: number | null;
    volume?: number | null;
    titrageMin?: number | null;
    titrageMax?: number | null;
    marqueId?: number | null;
    fabricantId?: number | null;
    paysId?: number | null;
    continentId?: number | null;
  }): Observable<Article[]> {
    let params = new HttpParams();

    if (filters?.couleurId != null)
      params = params.set('couleurId', String(filters.couleurId));
    if (filters?.typeId != null)
      params = params.set('typeId', String(filters.typeId));
    if (filters?.volume != null)
      params = params.set('volume', String(filters.volume));
    if (filters?.titrageMin != null)
      params = params.set('titrageMin', String(filters.titrageMin));
    if (filters?.titrageMax != null)
      params = params.set('titrageMax', String(filters.titrageMax));
    if (filters?.marqueId != null)
      params = params.set('marqueId', String(filters.marqueId));
    if (filters?.fabricantId != null)
      params = params.set('fabricantId', String(filters.fabricantId));
    if (filters?.paysId != null)
      params = params.set('paysId', String(filters.paysId));
    if (filters?.continentId != null)
      params = params.set('continentId', String(filters.continentId));

    return this.http.get<Article[]>(`${this.baseUrl}/api/article/search`, {
      params,
    });
  }

  // Helpers (pratiques pour ReadComponent)
  getByCouleurId(idCouleur: number): Observable<Article[]> {
    return this.search({ couleurId: idCouleur });
  }

  getByType(idType: number): Observable<Article[]> {
    return this.search({ typeId: idType });
  }

  /**
   * Liste des volumes disponibles (ex: [33, 75])
   * Endpoint back : GET /api/article/volumes
   */
  getVolumes(): Observable<number[]> {
    return this.http.get<number[]>(`${this.baseUrl}/api/article/volumes`);
  }

  // ----------------------------
  // Référentiels (listes déroulantes)
  // ----------------------------

  getCouleurs(): Observable<Couleur[]> {
    return this.http.get<Couleur[]>(`${this.baseUrl}/api/couleur/all`);
  }

  getTypes(): Observable<TypeBiere[]> {
    return this.http.get<TypeBiere[]>(`${this.baseUrl}/api/typeBiere/all`);
  }

  getFabricants(): Observable<Fabricant[]> {
    return this.http.get<Fabricant[]>(`${this.baseUrl}/api/fabricant/all`);
  }

  getMarques(): Observable<Marque[]> {
    return this.http.get<Marque[]>(`${this.baseUrl}/api/marque/all`);
  }

  getPays(): Observable<Pays[]> {
    return this.http.get<Pays[]>(`${this.baseUrl}/api/pays/all`);
  }

  getContinents(): Observable<Continent[]> {
    return this.http.get<Continent[]>(`${this.baseUrl}/api/continent/all`);
  }
}
