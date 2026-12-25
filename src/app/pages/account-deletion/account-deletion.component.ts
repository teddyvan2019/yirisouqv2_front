import { Component } from '@angular/core';
import { AuthService } from '../../services/auth.service';

/** Page publique : Google demande une adresse web où supprimer son compte sans l'application. */
@Component({
  selector: 'app-account-deletion',
  templateUrl: './account-deletion.component.html'
})
export class AccountDeletionComponent {
  email = this.auth.currentUser?.email || '';
  password = '';
  confirmed = false;
  isLoading = false;
  error = '';
  done = false;

  constructor(public auth: AuthService) {}

  submit(): void {
    if (this.isLoading || !this.confirmed || !this.email.trim() || !this.password) return;
    this.isLoading = true;
    this.error = '';
    this.auth.deleteAccount(this.email.trim(), this.password).subscribe({
      next: () => {
        this.isLoading = false;
        this.password = '';
        this.done = true;
      },
      error: err => {
        this.isLoading = false;
        this.error = err.status === 429
          ? 'Trop de tentatives. Patientez une minute avant de réessayer.'
          : (err.status >= 400 && err.status < 500 && err.error?.message) || 'Le compte n\'a pas pu être supprimé. Réessayez dans un instant.';
      }
    });
  }
}
