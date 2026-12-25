import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-auth',
  templateUrl: './auth.component.html',
  styleUrls: ['./auth.component.css']
})
export class AuthComponent implements OnInit {
  mode: 'login' | 'register' | 'forgot' | 'reset' = 'login';

  readonly titles = {
    login: ['Connexion', 'Accédez à votre espace acheteur, boutique, agence ou livreur.'],
    register: ['Créer un compte', 'Rejoignez la place de marché internationale.'],
    forgot: ['Mot de passe oublié', 'Indiquez votre adresse e-mail pour recevoir un lien de réinitialisation.'],
    reset: ['Nouveau mot de passe', 'Choisissez un nouveau mot de passe pour votre compte.']
  };

  // Réinitialisation du mot de passe
  resetToken = '';
  newPassword = '';
  newPasswordConfirm = '';
  
  // Login fields
  loginEmail = '';
  loginPassword = '';
  
  // Register fields
  regName = '';
  regEmail = '';
  regPassword = '';
  regPhone = '';
  regRole: 'BUYER' | 'VENDOR' | 'DELIVERY_AGENCY' = 'BUYER';
  regStoreName = '';
  regStoreCountry = "Côte d'Ivoire";
  regAgencyName = '';
  regAgencyCountry = "Côte d'Ivoire";

  errorMessage = '';
  infoMessage = '';
  isLoading = false;

  constructor(
    public auth: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    if (this.route.snapshot.routeConfig?.path !== 'auth/reset') {
      // Liens « Ouvrir une boutique » et « Inscrire mon agence »
      this.route.queryParamMap.subscribe(params => {
        const role = params.get('role');
        if (role !== 'VENDOR' && role !== 'DELIVERY_AGENCY') return;
        this.setMode('register');
        this.regRole = role;
      });
      return;
    }

    const params = new URLSearchParams(this.route.snapshot.fragment || '');
    this.resetToken = params.get('token') || '';
    this.loginEmail = params.get('email') || '';
    // Retire le jeton de la barre d'adresse et de l'historique
    history.replaceState(history.state, '', '/auth/reset');

    if (this.resetToken && this.loginEmail) {
      this.mode = 'reset';
    } else {
      this.mode = 'forgot';
      this.errorMessage = 'Ce lien est incomplet. Demandez-en un nouveau.';
    }
  }

  setMode(mode: AuthComponent['mode']): void {
    this.mode = mode;
    this.errorMessage = '';
    this.infoMessage = '';
  }

  onForgot(): void {
    this.errorMessage = '';
    this.infoMessage = '';
    this.isLoading = true;
    this.auth.forgotPassword(this.loginEmail).subscribe({
      next: res => {
        this.isLoading = false;
        this.infoMessage = res.message;
      },
      error: err => {
        this.isLoading = false;
        this.errorMessage = err.status === 429
          ? 'Trop de demandes. Patientez une minute avant de réessayer.'
          : 'La demande n\'a pas pu être envoyée. Vérifiez l\'adresse puis réessayez.';
      }
    });
  }

  onReset(): void {
    this.errorMessage = '';
    this.infoMessage = '';
    if (this.newPassword !== this.newPasswordConfirm) {
      this.errorMessage = 'Les deux mots de passe sont différents.';
      return;
    }
    this.isLoading = true;
    this.auth.resetPassword({
      token: this.resetToken,
      email: this.loginEmail,
      password: this.newPassword,
      password_confirmation: this.newPasswordConfirm
    }).subscribe({
      next: res => {
        this.isLoading = false;
        this.newPassword = this.newPasswordConfirm = this.resetToken = '';
        this.setMode('login');
        this.infoMessage = res.message;
      },
      error: err => {
        this.isLoading = false;
        if (err.error?.errors?.token) this.setMode('forgot'); // lien expiré ou déjà utilisé
        this.errorMessage = err.status === 429
          ? 'Trop de tentatives. Patientez une minute avant de réessayer.'
          : err.error?.message || 'Le mot de passe n\'a pas pu être modifié.';
      }
    });
  }

  onLogin(): void {
    this.errorMessage = '';
    this.infoMessage = '';
    this.isLoading = true;

    this.auth.login({
      email: this.loginEmail,
      password: this.loginPassword
    }).subscribe({
      next: () => {
        this.isLoading = false;
        this.redirectAfterAuth();
      },
      error: err => {
        this.isLoading = false;
        this.errorMessage = err.error?.message || 'Identifiants incorrects.';
      }
    });
  }

  onRegister(): void {
    this.errorMessage = '';
    this.infoMessage = '';
    this.isLoading = true;

    const payload: any = {
      name: this.regName,
      email: this.regEmail,
      password: this.regPassword,
      phone: this.regPhone,
      role: this.regRole
    };

    if (this.regRole === 'VENDOR') {
      payload.store_name = this.regStoreName;
      payload.store_country = this.regStoreCountry;
    }
    if (this.regRole === 'DELIVERY_AGENCY') {
      payload.agency_name = this.regAgencyName;
      payload.agency_country = this.regAgencyCountry;
    }

    this.auth.register(payload).subscribe({
      next: () => {
        this.isLoading = false;
        this.redirectAfterAuth();
      },
      error: err => {
        this.isLoading = false;
        this.errorMessage = err.error?.message || 'Erreur lors de la création du compte.';
      }
    });
  }

  private redirectAfterAuth(): void {
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
    if (returnUrl && returnUrl.startsWith('/') && !returnUrl.startsWith('//') && !returnUrl.startsWith('/auth')) {
      this.router.navigateByUrl(returnUrl);
      return;
    }

    if (this.auth.isAdmin()) this.router.navigate(['/admin']);
    else if (this.auth.isVendor()) this.router.navigate(['/vendor']);
    else if (this.auth.isAgency()) this.router.navigate(['/agency']);
    else if (this.auth.isDelivery()) this.router.navigate(['/courier']);
    else this.router.navigate(['/']);
  }
}
