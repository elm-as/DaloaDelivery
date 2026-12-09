import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Camera, Shield, X, Check, Phone } from 'lucide-react';
import { deliveryAssignmentService } from '../../services/deliveryAssignmentService';
import { supabase } from '../../lib/supabase';
import toast from 'react-hot-toast';
import { friendlyError } from '../../lib/messages';
import { haptic } from '../../lib/haptics';
import { isFestiveSeason, festiveGreeting } from '../../lib/season';

interface DeliveryVerificationModalProps {
  assignmentId: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  buyerPhone?: string | null;
}

export default function DeliveryVerificationModal({
  assignmentId,
  isOpen,
  onClose,
  onSuccess,
  buyerPhone,
}: DeliveryVerificationModalProps) {
  const [otp, setOtp] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [step, setStep] = useState<'otp' | 'photo' | 'verifying'>('otp');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [cashAmount, setCashAmount] = useState<number | null>(null);
  const [requiresOtp, setRequiresOtp] = useState<boolean>(true);
  // Tournée multi-boutiques : ce que transporte le livreur, et ce que le client refuse.
  const [groupItems, setGroupItems] = useState<Array<{ id: string; shop: string; amount: number }>>([]);
  const [refused, setRefused] = useState<string[]>([]);
  const [refusalReason, setRefusalReason] = useState('');
  const [showRefusal, setShowRefusal] = useState(false);
  const REFUSAL_REASONS = ['Article abîmé', 'Pas conforme à l’annonce', 'Mauvaise taille', 'Ne veut plus cet article'];
  const keptAmount = groupItems.filter((i) => !refused.includes(i.id)).reduce((sum, i) => sum + i.amount, 0);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    (async () => {
      const { data } = await supabase
        .from('delivery_assignments')
        .select('is_express, payer_role, delivery_price, delivery_group_id, orders:order_id(payment_method, total_amount)')
        .eq('id', assignmentId)
        .maybeSingle();
      if (!active) return;

      const row = data as any;
      const order = Array.isArray(row?.orders) ? row?.orders[0] : row?.orders;
      const isExpress = Boolean(row?.is_express);
      setRefused([]);
      setRefusalReason('');
      setShowRefusal(false);
      let items: Array<{ id: string; shop: string; amount: number }> = [];
      if (row?.delivery_group_id) {
        const { data: siblings } = await supabase
          .from('orders')
          .select('id, status, total_amount, seller:seller_id(shop_name, full_name)')
          .eq('delivery_group_id' as any, row.delivery_group_id);
        items = ((siblings as any[]) || [])
          .filter((o) => ['in_transit', 'picked_up'].includes(o.status))
          .map((o) => ({ id: o.id, shop: String(o.seller?.shop_name || o.seller?.full_name || 'Boutique').trim(), amount: Number(o.total_amount) || 0 }));
      }
      if (!active) return;
      setGroupItems(items);

      if (isExpress) {
        setRequiresOtp(true);
        setStep('otp');
        if (row?.payer_role === 'recipient') {
          setCashAmount(Number(row?.delivery_price || order?.total_amount) || 0);
        } else {
          setCashAmount(null);
        }
      } else if (order && order.payment_method && order.payment_method !== 'online') {
        setRequiresOtp(false);
        setCashAmount(items.length ? items.reduce((sum, i) => sum + i.amount, 0) : Number(order.total_amount) || 0);
        setStep('photo');
      } else {
        setRequiresOtp(true);
        setCashAmount(null);
        setStep('otp');
      }
    })();
    return () => {
      active = false;
    };
  }, [isOpen, assignmentId]);

  const handlePhotoCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPhotoFile(file);
      setPhotoPreviewUrl(URL.createObjectURL(file));
    }
  };

  const uploadPhotoAndVerify = async () => {
    if (!photoFile) {
      toast.error('Photo requise');
      return;
    }

    setUploading(true);
    setStep('verifying');
    const positionPromise = new Promise<GeolocationPosition | null>((resolve) => {
      if (!navigator.geolocation) return resolve(null);
      navigator.geolocation.getCurrentPosition(resolve, () => resolve(null), {
        enableHighAccuracy: false,
        maximumAge: 120000,
        timeout: 4000,
      });
    });
    try {
      const ext = photoFile.name.split('.').pop() || 'jpg';
      const filePath = `${assignmentId}_${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from('delivery-photos')
        .upload(filePath, photoFile, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from('delivery-photos')
        .getPublicUrl(filePath);

      const photoUrl = urlData.publicUrl;
      const position = await positionPromise;

      const result = await deliveryAssignmentService.verifyDelivery(
        assignmentId,
        otp,
        photoUrl,
        position?.coords.latitude ?? null,
        position?.coords.longitude ?? null,
        refused.length ? refused : undefined,
        refused.length ? refusalReason : undefined
      );

      haptic('success');
      const back = result.returns.length ? ` À rapporter : ${result.returns.join(', ')}.` : '';
      const done = (cashAmount != null ? 'Livraison et encaissement validés !' : 'Livraison validée avec succès !') + back;
      // Pendant les fêtes, un petit mot de l'équipe pour le livreur.
      toast.success(isFestiveSeason() ? `${done} ${festiveGreeting()} et merci 🎄` : done);
      onSuccess();
      onClose();
      setOtp('');
      setPhotoFile(null);
      setPhotoPreviewUrl('');
      setStep('otp');
    } catch (error: any) {
      const msg = error?.message || '';
      if (msg.includes('OTP incorrect') || msg.includes('invalid_otp')) {
        haptic('error');
        toast.error(friendlyError(error, 'Code OTP incorrect'));
        setStep('otp');
      } else {
        toast.error(friendlyError(error, 'Erreur lors de la validation de livraison'));
        setStep('photo');
      }
    } finally {
      setUploading(false);
    }
  };

  const handleOtpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length === 6) {
      setStep('photo');
    } else {
      toast.error("L'OTP doit contenir 6 chiffres");
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-[500] p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="bg-white rounded-3xl w-full max-w-md p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-lg font-bold text-grey-900">Vérification Livraison</h2>
                <p className="text-sm text-grey-500">Confirmez la remise au destinataire</p>
              </div>
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-grey-100 flex items-center justify-center text-grey-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between mb-6">
              <div className={`flex items-center gap-2 ${step === 'otp' || step === 'photo' || step === 'verifying' ? 'text-primary' : 'text-grey-300'}`}>
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${step === 'otp' ? 'bg-primary text-white' : 'bg-primary text-white'}`}>
                  {step === 'otp' ? '1' : <Check className="w-3 h-3" />}
                </div>
                <span className="text-xs font-bold">{requiresOtp ? 'OTP' : 'Espèces'}</span>
              </div>
              <div className={`flex-1 h-0.5 mx-2 ${step === 'photo' || step === 'verifying' ? 'bg-primary' : 'bg-grey-200'}`} />
              <div className={`flex items-center gap-2 ${step === 'photo' || step === 'verifying' ? 'text-primary' : 'text-grey-300'}`}>
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${step === 'photo' || step === 'verifying' ? 'bg-primary text-white' : 'bg-grey-200'}`}>
                  {step === 'verifying' ? <Check className="w-3 h-3" /> : '2'}
                </div>
                <span className="text-xs font-bold">Photo</span>
              </div>
            </div>

            {step === 'otp' && (
              <form onSubmit={handleOtpSubmit}>
                {buyerPhone && (
                  <div className="flex items-center gap-3 p-3 bg-[#E5F0FF] rounded-xl mb-5 border border-blue-200">
                    <div className="w-9 h-9 rounded-full bg-[#E5F0FF] flex items-center justify-center flex-shrink-0">
                      <Phone className="w-4 h-4 text-[#0066CC]" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-bold text-[#0066CC] uppercase tracking-wider">Destinataire à contacter</p>
                      <a href={`tel:${buyerPhone}`} className="text-[15px] font-bold text-[#0066CC] hover:underline">
                        {buyerPhone}
                      </a>
                    </div>
                  </div>
                )}
                <div className="mb-6">
                  <label className="block text-sm font-bold text-grey-900 mb-2">
                    Code OTP du destinataire
                  </label>
                  <input
                    type="text"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="000000"
                    className="w-full px-4 py-3 border-2 border-grey-200 rounded-xl text-center text-2xl font-bold tracking-widest focus:border-primary focus:outline-none"
                    maxLength={6}
                    autoFocus
                  />
                  <p className="text-xs text-grey-500 mt-2 text-center">
                    Entrez le code à 6 chiffres fourni par le destinataire
                  </p>
                </div>
                <button
                  type="submit"
                  className="w-full py-3 bg-primary text-white rounded-xl text-sm font-bold active:scale-[0.97] transition-transform"
                >
                  Continuer
                </button>
              </form>
            )}

            {step === 'photo' && (
              <div>
                {cashAmount != null && (
                  <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
                    <p className="font-bold">Encaissement espèces à la remise</p>
                    <p className="mt-0.5">
                      Encaissez {(groupItems.length ? keptAmount : cashAmount).toLocaleString('fr-FR')} FCFA auprès du destinataire.
                    </p>
                  </div>
                )}
                {groupItems.length > 1 && (
                  <div className="mb-4 rounded-xl border border-grey-200 p-3 text-sm">
                    <button
                      type="button"
                      onClick={() => setShowRefusal((v) => !v)}
                      className="w-full min-h-[44px] text-left font-bold text-grey-900"
                    >
                      Le client refuse un article ?
                    </button>
                    {showRefusal && (
                      <div className="mt-2 space-y-2">
                        {groupItems.map((item) => {
                          const on = refused.includes(item.id);
                          return (
                            <label key={item.id} className={`flex min-h-[44px] items-center gap-3 rounded-lg border px-3 ${on ? 'border-primary bg-primary-50' : 'border-grey-200'}`}>
                              <input
                                type="checkbox"
                                checked={on}
                                onChange={() => setRefused((p) => (on ? p.filter((x) => x !== item.id) : [...p, item.id]))}
                              />
                              <span className="flex-1 font-semibold text-grey-900">{item.shop}</span>
                              <span className="tabular-nums text-grey-500">{item.amount.toLocaleString('fr-FR')} F</span>
                            </label>
                          );
                        })}
                        <div className="flex flex-wrap gap-2 pt-1">
                          {REFUSAL_REASONS.map((r) => (
                            <button
                              type="button"
                              key={r}
                              onClick={() => setRefusalReason(r)}
                              className={`min-h-[36px] rounded-full border px-3 text-xs ${refusalReason === r ? 'border-primary bg-primary-50 text-primary' : 'border-grey-200 text-grey-700'}`}
                            >
                              {r}
                            </button>
                          ))}
                        </div>
                        {refused.length >= groupItems.length ? (
                          <p className="text-xs font-semibold text-red-600">Il refuse tout : utilisez plutôt le signalement de refus client.</p>
                        ) : refused.length > 0 ? (
                          <p className="text-xs text-grey-600">Ces articles repartent avec vous chez leur boutique.</p>
                        ) : null}
                      </div>
                    )}
                  </div>
                )}
                <div className="mb-4">
                  <label className="block text-sm font-bold text-grey-900 mb-2">
                    Photo de livraison (obligatoire)
                  </label>
                  <div className="border-2 border-dashed border-grey-200 rounded-xl p-6 text-center">
                    {!photoFile ? (
                      <div>
                        <Camera className="w-12 h-12 text-grey-300 mx-auto mb-2" />
                        <p className="text-sm text-grey-500 mb-3">Prendre une photo de la livraison</p>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          capture="environment"
                          onChange={handlePhotoCapture}
                          className="hidden"
                          id="photo-upload-delivery"
                        />
                        <label
                          htmlFor="photo-upload-delivery"
                          className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-bold cursor-pointer inline-block"
                        >
                          Capturer
                        </label>
                      </div>
                    ) : (
                      <div>
                        <div className="bg-green-50 rounded-lg p-3 mb-3">
                          <Check className="w-6 h-6 text-green-600 mx-auto mb-1" />
                          <p className="text-sm font-bold text-green-700">Photo capturée</p>
                          {photoPreviewUrl && (
                            <img
                              src={photoPreviewUrl}
                              alt="Aperçu photo livraison"
                              className="mt-2 max-h-40 rounded-lg mx-auto"
                            />
                          )}
                        </div>
                        <button
                          onClick={() => {
                            setPhotoFile(null);
                            setPhotoPreviewUrl('');
                          }}
                          className="text-sm text-grey-500 underline"
                        >
                          Reprendre
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {photoFile && (
                  <button
                    onClick={uploadPhotoAndVerify}
                    disabled={uploading}
                    className="w-full py-3 bg-success text-white rounded-xl text-sm font-bold active:scale-[0.97] transition-transform disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {uploading ? 'Envoi de la photo...' : 'Valider la livraison'}
                  </button>
                )}
              </div>
            )}

            {step === 'verifying' && (
              <div className="text-center py-8">
                <Shield className="w-16 h-16 text-primary mx-auto mb-4 animate-pulse" />
                <p className="text-lg font-bold text-grey-900 mb-2">Vérification en cours...</p>
                <p className="text-sm text-grey-500">Validation de la remise et envoi de la photo</p>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
