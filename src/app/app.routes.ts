import { Routes } from '@angular/router';
import { HomeComponent } from './pages/home/home.component';
import { ReadComponent } from './pages/read/read.component';
import { CreateComponent } from './pages/create/create.component';
import { DeleteComponent } from './pages/delete/delete.component';
import { UpdateComponent } from './pages/update/update.component';

export const routes: Routes = [
	// http://localhost:4200/  -> HomeComponent
	{ path: '', component: HomeComponent },

	// http://localhost:4200/read -> ReadComponent
	{ path: 'read', component: ReadComponent },

	// futurs
	{ path: 'create', component: CreateComponent },
	// ✅ Page de saisie ID
	{ path: 'update', component: UpdateComponent },

	// ✅ Page d'édition
	{ path: 'update/:id', component: UpdateComponent },
	{ path: 'delete', component: DeleteComponent },

	// fallback (si URL inconnue)
	{ path: '**', redirectTo: '' },
];