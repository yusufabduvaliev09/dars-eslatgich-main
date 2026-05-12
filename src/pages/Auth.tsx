import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { auth } from '@/integrations/firebase/config';
import { signUp, signIn } from '@/integrations/firebase/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { IslamicStar } from '@/components/IslamicStar';
import { AlertCircle, Loader2 } from 'lucide-react';

export default function Auth() {
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Redirect if already logged in
  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      if (user) {
        navigate('/');
      }
    });
    return unsubscribe;
  }, [navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        const { error: authError } = await signIn(email, password);
        if (authError) {
          setError(authError);
        } else {
          navigate('/');
        }
      } else {
        const { error: authError } = await signUp(email, password, displayName);
        if (authError) {
          setError(authError);
        } else {
          navigate('/');
        }
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <IslamicStar className="w-12 h-12 text-amber-500" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Dars wa Amaliyot</h1>
          <p className="text-slate-400">Islomiy ta'lim va intizom jadvali</p>
        </div>

        <Card className="bg-slate-800 border-slate-700">
          <CardHeader>
            <CardTitle className="text-white">
              {isLogin ? 'Kirish' : 'Ro\'yxatdan o\'tish'}
            </CardTitle>
            <CardDescription>
              {isLogin
                ? 'Hisobingizga kirish uchun email va parolni kiriting'
                : 'Yangi hisob ochish uchun ma\'lumotlarni to\'ldiring'}
            </CardDescription>
          </CardHeader>

          <CardContent>
            {error && (
              <Alert variant="destructive" className="mb-4 bg-red-900 border-red-700">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription className="text-red-200">{error}</AlertDescription>
              </Alert>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {!isLogin && (
                <div>
                  <label className="text-sm font-medium text-slate-200">
                    Ism (ixtiyoriy)
                  </label>
                  <Input
                    type="text"
                    placeholder="Ismingiz"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-500"
                    disabled={loading}
                  />
                </div>
              )}

              <div>
                <label className="text-sm font-medium text-slate-200">Email</label>
                <Input
                  type="email"
                  placeholder="example@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-500"
                  required
                  disabled={loading}
                />
              </div>

              <div>
                <label className="text-sm font-medium text-slate-200">Parol</label>
                <Input
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-500"
                  required
                  disabled={loading}
                />
              </div>

              <Button
                type="submit"
                className="w-full bg-amber-600 hover:bg-amber-700 text-white"
                disabled={loading}
              >
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isLogin ? 'Kirish' : 'Ro\'yxatdan o\'tish'}
              </Button>
            </form>

            <div className="mt-6 text-center">
              <p className="text-slate-400 text-sm">
                {isLogin ? "Hisobingiz yo'qmi? " : "Allaqachon hisobingiz bormi? "}
                <button
                  type="button"
                  onClick={() => {
                    setIsLogin(!isLogin);
                    setError('');
                  }}
                  className="text-amber-500 hover:text-amber-400 font-medium"
                  disabled={loading}
                >
                  {isLogin ? "Ro'yxatdan o'tish" : 'Kirish'}
                </button>
              </p>
            </div>
          </CardContent>
        </Card>

        <p className="text-slate-500 text-xs text-center mt-6">
          2026 © Dars wa Amaliyot. Barcha huquqlar himoyalangan.
        </p>
      </motion.div>
    </div>
  );
}
