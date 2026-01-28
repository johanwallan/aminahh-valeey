
import React, { useState } from 'react';
import { X, ShieldCheck, CreditCard, Smartphone, CheckCircle2, IndianRupee, Info } from 'lucide-react';

interface PaymentModalProps {
  amount: number;
  onSuccess: () => void;
  onClose: () => void;
}

const PaymentModal: React.FC<PaymentModalProps> = ({ amount, onSuccess, onClose }) => {
  const [method, setMethod] = useState<'upi' | 'card'>('upi');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDone, setIsDone] = useState(false);
  
  const commission = amount * 0.05;
  const subtotal = amount - commission;
  const total = amount;

  const handlePay = () => {
    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      setIsDone(true);
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 2000);
    }, 2000);
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-[48px] overflow-hidden shadow-2xl relative border border-slate-100 dark:border-slate-800">
        <button onClick={onClose} className="absolute top-8 right-8 text-slate-400 hover:text-slate-600 dark:hover:text-white z-10 p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-all"><X size={24} /></button>
        
        <div className="kashmiri-gradient p-10 text-white relative">
          <h2 className="text-2xl font-black tracking-tight mb-2">Secure Valley Checkout</h2>
          <p className="text-white/70 text-sm font-medium italic">Funds held in Escrow Shield until your final approval.</p>
          <div className="absolute -bottom-6 right-10 w-20 h-20 bg-white dark:bg-slate-800 rounded-3xl shadow-2xl flex items-center justify-center text-chinar border-4 border-white dark:border-slate-900">
             <ShieldCheck size={40} />
          </div>
        </div>

        <div className="p-10 pt-16">
          <div className="bg-slate-50 dark:bg-slate-800/50 p-6 rounded-[32px] mb-8 space-y-4 border border-slate-100 dark:border-slate-700">
            <div className="flex justify-between items-center text-xs font-bold text-slate-500">
               <span>Talent Payout</span>
               <span>₹{subtotal.toLocaleString()}</span>
            </div>
            <div className="flex justify-between items-center text-xs font-bold text-slate-500">
               <span className="flex items-center gap-1.5">Platform Fee (5%) <Info size={12}/></span>
               <span>₹{commission.toLocaleString()}</span>
            </div>
            <div className="pt-4 border-t border-slate-200 dark:border-slate-700 flex justify-between items-center">
               <span className="text-[10px] font-black uppercase tracking-widest">Total Escrow Amount</span>
               <div className="flex items-center text-3xl font-black text-chinar dark:text-saffron">
                 <IndianRupee size={24} strokeWidth={3} />
                 {total.toLocaleString()}
               </div>
            </div>
          </div>

          {!isDone ? (
            <>
              <div className="grid grid-cols-2 gap-4 mb-8">
                <button 
                  onClick={() => setMethod('upi')}
                  className={`flex flex-col items-center p-6 rounded-3xl border-2 transition-all ${method === 'upi' ? 'border-chinar bg-chinar/5 text-chinar' : 'border-slate-100 dark:border-slate-800 text-slate-400'}`}
                >
                  <Smartphone className={method === 'upi' ? 'text-chinar' : ''} size={32} />
                  <span className={`mt-3 text-[10px] font-black uppercase tracking-widest ${method === 'upi' ? 'text-chinar' : ''}`}>UPI Apps</span>
                </button>
                <button 
                  onClick={() => setMethod('card')}
                  className={`flex flex-col items-center p-6 rounded-3xl border-2 transition-all ${method === 'card' ? 'border-chinar bg-chinar/5 text-chinar' : 'border-slate-100 dark:border-slate-800 text-slate-400'}`}
                >
                  <CreditCard className={method === 'card' ? 'text-chinar' : ''} size={32} />
                  <span className={`mt-3 text-[10px] font-black uppercase tracking-widest ${method === 'card' ? 'text-chinar' : ''}`}>Card / Stripe</span>
                </button>
              </div>

              {method === 'upi' ? (
                <div className="space-y-4 mb-8">
                  <input type="text" placeholder="Enter UPI ID (e.g. name@okaxis)" className="w-full p-5 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl outline-none font-bold text-sm focus:ring-4 focus:ring-chinar/10" />
                  <div className="flex gap-4 justify-center opacity-40 grayscale group-hover:grayscale-0 transition-all">
                    <img src="https://img.icons8.com/color/48/google-pay.png" className="h-8" />
                    <img src="https://img.icons8.com/color/48/phone-pe.png" className="h-8" />
                    <img src="https://img.icons8.com/color/48/paytm.png" className="h-8" />
                  </div>
                </div>
              ) : (
                <div className="space-y-4 mb-8">
                  <input type="text" placeholder="Card Number" className="w-full p-5 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl outline-none font-bold text-sm focus:ring-4 focus:ring-chinar/10" />
                  <div className="grid grid-cols-2 gap-4">
                    <input type="text" placeholder="MM/YY" className="p-5 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl outline-none font-bold text-sm" />
                    <input type="text" placeholder="CVC" className="p-5 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl outline-none font-bold text-sm" />
                  </div>
                </div>
              )}

              <button 
                onClick={handlePay}
                disabled={isProcessing}
                className="w-full bg-chinar text-white py-6 rounded-[24px] font-black text-lg hover:bg-chinar/90 transition-all flex items-center justify-center gap-3 shadow-2xl shadow-chinar/20 disabled:opacity-50 active:scale-95"
              >
                {isProcessing ? 'Verifying Gateway...' : `Secure Pay ₹${total.toLocaleString()}`}
                {!isProcessing && <ShieldCheck size={20} />}
              </button>
            </>
          ) : (
            <div className="py-12 text-center animate-in zoom-in duration-500">
              <div className="w-24 h-24 bg-green-100 dark:bg-green-900/20 text-green-600 rounded-full flex items-center justify-center mx-auto mb-8 shadow-inner">
                <CheckCircle2 size={56} />
              </div>
              <h3 className="text-3xl font-black text-slate-900 dark:text-white mb-3">Escrow Secured</h3>
              <p className="text-slate-500 dark:text-slate-400 font-medium">Your funds are now protected. <br/>Messaging is active for this order.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PaymentModal;
