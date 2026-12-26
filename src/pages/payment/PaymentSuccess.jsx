import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { CheckCircle, Loader2 } from 'lucide-react';
import { apiRequest, getAuthToken, setAuthSession } from '../../utils/api';

const PaymentSuccess = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  
  const txnRef = searchParams.get('txnRef');

  useEffect(() => {
    const refreshUser = async () => {
      try {
        const response = await apiRequest('/users/profile');
        if (response?.data) {
          // Update the local storage with the new user data (role & expiresAt)
          setAuthSession({ user: response.data, token: getAuthToken() });
        }
      } catch (err) {
        console.error('Failed to refresh user profile:', err);
      } finally {
        setLoading(false);
      }
    };
    
    refreshUser();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-surface rounded-3xl shadow-xl p-8 text-center">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-12">
            <Loader2 className="w-16 h-16 text-primary animate-spin mb-4" />
            <p className="text-slate-500 font-medium">Finalizing your upgrade...</p>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="w-24 h-24 bg-green-100 text-secondary rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle size={48} />
            </div>
            <div>
              <h2 className="text-3xl font-black text-dark-bg">Payment Successful!</h2>
              <p className="text-slate-500 mt-3 leading-relaxed">
                Thank you for your purchase. Your account has been successfully upgraded.
              </p>
            </div>
            
            <div className="bg-slate-50 rounded-xl p-4 text-left border border-slate-100">
              <div className="flex justify-between py-2 border-b border-slate-100 last:border-0">
                <span className="text-slate-500 font-medium">Transaction Ref:</span>
                <span className="text-dark-bg font-bold">{txnRef || 'N/A'}</span>
              </div>
            </div>

            <button 
              onClick={() => navigate('/settings')}
              className="w-full py-4 bg-primary text-white rounded-xl font-bold text-lg hover:bg-primary-dark transition shadow-lg shadow-primary/30"
            >
              Return to Settings
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default PaymentSuccess;
