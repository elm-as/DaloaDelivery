import { useState, useEffect } from 'react';
import { initialAvatar } from '../utils/initialAvatar';
import { Link } from 'react-router-dom';
import { Search, Bike, Car, Truck, ChevronRight, Star, MapPin, User, ShieldCheck } from 'lucide-react';
import { deliveryPersonService, rotateDeliveryPersonsEquitably } from '../services/deliveryPersonService';
import type { DeliveryPerson } from '../types/livreur';
import ProBadge from '../components/ui/ProBadge';
import { useSEO } from '../hooks/useSEO';
import { getOptimizedImageUrl } from '../utils/imageOptimizer';

const CATEGORIES = [
  { id: 'Moto', label: 'Moto', icon: Bike, color: 'bg-primary-50 text-primary' },
  { id: 'Vélo', label: 'Vélo', icon: Bike, color: 'bg-secondary-50 text-secondary' },
  { id: 'Voiture', label: 'Voiture', icon: Car, color: 'bg-success-50 text-success-700' },
  { id: 'Triporteur', label: 'Triporteur', icon: Truck, color: 'bg-warning-50 text-warning-700' },
];

export default function HomePage() {
  const [topLivreurs, setTopLivreurs] = useState<DeliveryPerson[]>([]);
  const [totalAvailableCount, setTotalAvailableCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const deliveryServiceSchema = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    serviceType: 'Livraison express et coursier de proximité',
    provider: {
      '@type': 'Organization',
      name: 'DaloaDelivery',
      url: 'https://delivery.daloamarket.com',
    },
    areaServed: {
      '@type': 'City',
      name: 'Daloa',
      addressCountry: 'CI',
    },
    description: 'Trouvez un livreur vérifié à Daloa (moto, vélo, voiture, triporteur) pour vos colis, repas et marchandises.',
  };

  useSEO('Livreurs fiables à Daloa : Service de Livraison Express', {
    description: 'Trouvez rapidement un livreur disponible à Daloa (Côte d\'Ivoire). Coursiers vérifiés par moto, vélo, voiture et triporteur avec suivi en temps réel.',
    keywords: 'livreur Daloa, livraison moto Daloa, coursier Côte d\'Ivoire, livraison express DaloaDelivery',
    canonical: 'https://delivery.daloamarket.com/',
    jsonLd: deliveryServiceSchema,
  });

  useEffect(() => {
    const fetchTop = async () => {
      try {
        const data = await deliveryPersonService.searchDeliveryPersons({ available_only: true });
        setTotalAvailableCount(data.length);
        // Mélange équitable des coursiers disponibles pour une visibilité juste
        const rotated = rotateDeliveryPersonsEquitably(data);
        // Afficher tous les coursiers en ligne (jusqu'à 8 au lieu de 3)
        setTopLivreurs(rotated.slice(0, 8));
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchTop();
  }, []);

  return (
    <div className="pb-12 bg-gray-50 min-h-screen">
      {/* App Header Background */}
      <div className="bg-[#FFF4E6] border-b border-[#FFE0B2] px-4 pt-6 pb-20 rounded-b-[36px] relative overflow-hidden text-gray-900">
        <div className="relative z-10 max-w-4xl mx-auto flex justify-between items-start">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-gray-900 leading-tight">
              Que souhaitez-vous<br />faire livrer ?
            </h1>
            <p className="text-gray-700 text-[15px] mt-1">Trouvez un livreur disponible à Daloa en quelques secondes.</p>
          </div>

          <Link
            to="/login"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#FFE0B2] bg-white text-gray-900 active:scale-95"
            aria-label="Mon compte"
          >
            <User className="w-5 h-5" />
          </Link>
        </div>
      </div>

      <div className="px-4 -mt-10 relative z-20 space-y-6 max-w-4xl mx-auto">
        {/* Search Bar */}
        <Link
          to="/annuaire"
          className="flex min-h-[54px] items-center gap-3 rounded-2xl border border-gray-200 bg-white p-3.5 transition-colors hover:border-primary-200 group"
        >
          <div className="w-9 h-9 rounded-xl bg-primary-50 text-primary flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
            <Search className="w-4 h-4" />
          </div>
          <span className="text-[15px] text-gray-500">Chercher un livreur, un quartier</span>
        </Link>

        {/* Categories */}
        <div>
          <div className="flex items-center justify-between mb-3 px-1">
            <h2 className="text-[17px] font-bold text-gray-900">Moyens de transport</h2>
          </div>
          <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              return (
                <Link
                  key={cat.id}
                  to={`/annuaire?type=${encodeURIComponent(cat.id)}`}
                  className="tap-target flex min-w-0 flex-col items-center gap-1.5 rounded-2xl border border-gray-200 bg-white p-2.5 transition-colors hover:border-primary-200 active:scale-95 group"
                >
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${cat.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="max-w-full truncate text-[13px] font-medium text-gray-800">{cat.label}</span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Top Livreurs */}
        <div>
          <div className="flex items-center justify-between mb-3 px-1">
            <div className="flex items-center gap-2">
              <h2 className="text-[17px] font-bold text-gray-900">Livreurs en ligne</h2>
              <span aria-hidden className="w-2 h-2 rounded-full bg-emerald-500" />
              {totalAvailableCount > 0 && (
                <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded-full text-[11px] font-bold border border-emerald-200/60">
                  {totalAvailableCount}
                </span>
              )}
            </div>
            <Link to="/annuaire" className="tap-target flex items-center gap-0.5 text-[13px] font-bold text-primary">
              Voir tout
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-2.5 sm:space-y-3">
            {loading ? (
              [1, 2, 3].map((i) => (
                <div key={i} className="bg-white rounded-2xl p-3 shadow-sm border border-gray-100 animate-pulse flex items-center gap-3">
                  <div className="w-12 h-12 bg-gray-200 rounded-full flex-shrink-0" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3.5 bg-gray-200 rounded w-1/3" />
                    <div className="h-3 bg-gray-200 rounded w-1/4" />
                  </div>
                </div>
              ))
            ) : topLivreurs.length === 0 ? (
              <div className="bg-white rounded-3xl p-8 text-center border border-dashed border-gray-200">
                <MapPin className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                <p className="text-xs text-gray-500 font-medium">Aucun livreur actuellement en ligne à Daloa.</p>
              </div>
            ) : (
              <>
                {topLivreurs.map((livreur) => (
                  <Link
                    key={livreur.id}
                    to={`/livreur/${livreur.id}`}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-white p-3 transition-colors hover:border-primary-200 group"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      {/* Avatar */}
                      <div className="relative flex-shrink-0">
                        <div className="w-12 h-12 rounded-full overflow-hidden bg-gray-100 border border-gray-200/80 flex items-center justify-center">
                          {livreur.photo_url && !livreur.photo_url.startsWith('blob:') ? (
                            <img 
                              src={getOptimizedImageUrl(livreur.photo_url, 120, 75) || livreur.photo_url} 
                              alt={livreur.name} 
                              className="w-full h-full object-cover" 
                              onError={(e) => {
                                const target = e.currentTarget;
                                target.onerror = null;
                                target.src = initialAvatar(livreur.name);
                              }}
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-primary-50 text-primary font-black text-base uppercase">
                              {livreur.name?.trim() ? livreur.name.trim().charAt(0) : 'L'}
                            </div>
                          )}
                        </div>
                        <div className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white ${livreur.is_available ? 'bg-emerald-500' : 'bg-gray-400'}`} />
                      </div>
                      
                      {/* Info */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <h3 className="font-bold text-sm text-gray-900 truncate leading-tight group-hover:text-primary transition-colors">
                            {livreur.name?.trim() || 'Livreur'}
                          </h3>
                          {livreur.verification_status === 'approved' && (
                            <ProBadge iconOnly size="xs" className="flex-shrink-0" />
                          )}
                        </div>
                        
                        <div className="flex items-center gap-2 mt-0.5 text-xs text-gray-500">
                          {livreur.total_reviews > 0 ? (
                            <div className="flex items-center gap-0.5 text-amber-700 font-bold tabular-nums">
                              <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                              <span>{livreur.rating.toFixed(1)}</span>
                            </div>
                          ) : (
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-semibold bg-gray-100 text-gray-600">
                              Nouveau
                            </span>
                          )}
                          <span>·</span>
                          <span className="font-medium text-gray-600">{livreur.vehicle_type}</span>
                          {livreur.coverage_zones && livreur.coverage_zones.length > 0 && (
                            <>
                              <span>·</span>
                              <span className="truncate text-gray-500 max-w-[100px]">{livreur.coverage_zones[0]}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Quick Action Button */}
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <span className="px-3 py-1.5 bg-gray-50 group-hover:bg-primary group-hover:text-white text-gray-700 rounded-xl text-xs font-bold transition-all border border-gray-100 flex items-center gap-1">
                        <span>Voir</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </Link>
                ))}

                {totalAvailableCount > topLivreurs.length && (
                  <Link
                    to="/annuaire"
                    className="mt-2 flex min-h-11 w-full items-center justify-center gap-1.5 rounded-2xl border border-primary-200 bg-white text-[15px] font-bold text-primary hover:bg-gray-50"
                  >
                    <span>Explorer tous les {totalAvailableCount} livreurs disponibles</span>
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                )}
              </>
            )}
          </div>
        </div>
        
        {/* Moyens de paiement & reversement partenaires */}
        <div className="bg-white rounded-3xl p-4 sm:p-5 border border-gray-100 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-black text-gray-900 leading-tight">
                Règlements & Reversements instantanés
              </h3>
              <p className="text-[11px] text-gray-500 font-medium mt-0.5">
                Paiements directs et reversements 100% sécurisés par Mobile Money
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 flex-shrink-0">
            <div className="h-8 px-2.5 bg-gray-50 border border-gray-200/80 rounded-xl flex items-center justify-center shadow-2xs" title="Wave Côte d'Ivoire">
              <img src="/wave-logo.png" alt="Wave" className="h-4 max-w-full object-contain" />
            </div>
            <div className="h-8 px-2.5 bg-gray-50 border border-gray-200/80 rounded-xl flex items-center justify-center shadow-2xs" title="Orange Money">
              <img src="/Orange_logo.svg" alt="Orange Money" className="h-4 max-w-full object-contain" />
            </div>
            <div className="h-8 px-2.5 bg-gray-50 border border-gray-200/80 rounded-xl flex items-center justify-center shadow-2xs" title="MTN MoMo">
              <img src="/MTN logo.jpeg" alt="MTN MoMo" className="h-4 max-w-full object-contain rounded-xs" />
            </div>
            <div className="h-8 px-2.5 bg-gray-50 border border-gray-200/80 rounded-xl flex items-center justify-center shadow-2xs" title="Moov Money">
              <img src="/moov-logo.png" alt="Moov Money" className="h-4 max-w-full object-contain" />
            </div>
          </div>
        </div>

        {/* Banner CTA Espace Livreur */}
        <div className="bg-[#FFF4E6] rounded-3xl p-5 shadow-sm text-gray-900 relative overflow-hidden border border-[#FFE0B2]">
          <div className="absolute right-0 bottom-0 opacity-[0.07] pointer-events-none">
            <Truck className="w-36 h-36 -mb-8 -mr-8 text-[#E65100]" />
          </div>
          <div className="relative z-10">
            <div className="inline-block bg-white text-[#E65100] px-2 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider mb-2 border border-[#FFE0B2]">
              Opportunité
            </div>
            <h3 className="font-black text-base sm:text-lg mb-1 text-gray-900">Vous êtes coursier à Daloa ?</h3>
            <p className="text-gray-600 text-xs mb-3.5 max-w-sm leading-relaxed">
              Rejoignez le réseau DaloaDelivery, recevez des courses directement sur votre téléphone et touchez 90% des frais de livraison.
            </p>
            <div className="flex gap-2.5">
              <Link
                to="/devenir-livreur"
                className="flex min-h-11 flex-1 items-center justify-center rounded-2xl bg-primary px-2 text-center text-[15px] font-bold text-white transition-colors hover:bg-primary-600"
              >
                Devenir livreur
              </Link>
              <Link
                to="/login"
                className="flex min-h-11 flex-1 items-center justify-center rounded-2xl border border-gray-200 bg-white px-2 text-center text-[15px] font-bold text-gray-900 transition-colors hover:bg-gray-50"
              >
                Espace livreur
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
