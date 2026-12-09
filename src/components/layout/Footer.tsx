import { Link } from 'react-router-dom';
import { MessageCircle, Mail, MapPin } from 'lucide-react';

export function Footer() {
  return (
    <footer className="bg-white border-t border-gray-200 text-gray-600 mt-auto">
      <div className="container-custom py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <img src="/logo.png" alt="DaloaDelivery" className="w-6 h-6 object-contain" />
              <span className="text-xl font-bold text-gray-900">DaloaDelivery</span>
            </div>
            <p className="text-gray-600 text-sm leading-relaxed">
              Trouvez un livreur fiable à Daloa pour tous vos besoins de livraison. Rapide, sécurisé et proche de chez vous.
            </p>
          </div>

          <div>
            <h3 className="text-gray-900 font-semibold mb-4">Liens rapides</h3>
            <nav className="flex flex-col gap-2">
              <Link to="/" className="text-gray-600 hover:text-primary transition-colors text-sm">Accueil</Link>
              <Link to="/annuaire" className="text-gray-600 hover:text-primary transition-colors text-sm">Annuaire des livreurs</Link>
              <Link to="/devenir-livreur" className="text-gray-600 hover:text-primary transition-colors text-sm">Devenir livreur</Link>
            </nav>
          </div>

          <div>
            <h3 className="text-gray-900 font-semibold mb-4">Informations légales</h3>
            <nav className="flex flex-col gap-2">
              <Link to="/terms" className="text-gray-600 hover:text-primary transition-colors text-sm">Conditions d'utilisation</Link>
              <Link to="/privacy" className="text-gray-600 hover:text-primary transition-colors text-sm">Confidentialité</Link>
              <Link to="/mentions-legales" className="text-gray-600 hover:text-primary transition-colors text-sm">Mentions légales</Link>
            </nav>
          </div>

          <div>
            <h3 className="text-gray-900 font-semibold mb-4">Contact</h3>
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2 text-gray-600 text-sm">
                <MapPin className="w-4 h-4 text-primary" />
                Daloa, Côte d'Ivoire
              </div>
              <a
                href="https://wa.me/2250704163361"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-gray-600 text-sm hover:text-gray-900 transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-primary" />
                WhatsApp +225 07 04 16 33 61
              </a>
              <div className="flex items-center gap-2 text-gray-600 text-sm">
                <Mail className="w-4 h-4 text-primary" />
                support@daloamarket.com
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-gray-200 mt-8 pt-8 text-center text-gray-500 text-sm">
          &copy; {new Date().getFullYear()} DaloaDelivery (ElmasCore), fondé par Elmas. Tous droits réservés.
        </div>
      </div>
    </footer>
  );
}
