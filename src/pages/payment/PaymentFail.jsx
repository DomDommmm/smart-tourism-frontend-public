import { useSearchParams, useNavigate } from 'react-router-dom';
import { XCircle } from 'lucide-react';

const PaymentFail = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  
  const txnRef = searchParams.get('txnRef');
  const responseCode = searchParams.get('responseCode');

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-surface rounded-3xl shadow-xl p-8 text-center">
        <div className="space-y-6">
          <div className="w-24 h-24 bg-red-100 text-danger rounded-full flex items-center justify-center mx-auto mb-6">
            <XCircle size={48} />
          </div>
          <div>
            <h2 className="text-3xl font-black text-dark-bg">Payment Failed</h2>
            <p className="text-slate-500 mt-3 leading-relaxed">
              We couldn't process your payment. It may have been canceled or declined by your bank.
            </p>
          </div>
          
          <div className="bg-slate-50 rounded-xl p-4 text-left border border-slate-100">
            <div className="flex justify-between py-2 border-b border-slate-100 last:border-0">
              <span className="text-slate-500 font-medium">Transaction Ref:</span>
              <span className="text-dark-bg font-bold">{txnRef || 'N/A'}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100 last:border-0">
              <span className="text-slate-500 font-medium">Error Code:</span>
              <span className="text-danger font-bold">{responseCode || 'N/A'}</span>
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <button 
              onClick={() => navigate('/dashboard')}
              className="flex-1 py-4 bg-slate-100 text-slate-500 hover:text-dark-bg rounded-xl font-bold transition"
            >
              Cancel
            </button>
            <button 
              onClick={() => navigate('/pricing')}
              className="flex-1 py-4 bg-primary text-white rounded-xl font-bold hover:bg-primary-dark transition shadow-lg shadow-primary/30"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentFail;
