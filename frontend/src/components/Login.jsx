import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { LogIn, AlertCircle, Sparkles } from 'lucide-react';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    const success = await login(username, password);
    if (!success) {
      setError('Invalid username or password');
    }
    setIsLoading(false);
  };

  const fillCredentials = (u, p = 'password123') => {
    setUsername(u);
    setPassword(p);
    setError('');
  };

  return (
    <div className="min-h-screen relative overflow-hidden flex flex-col items-center justify-center p-4">
      {/* Background Gradients */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-500/30 blur-[100px] rounded-full pointer-events-none animate-pulse-slow"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-indigo-500/20 blur-[120px] rounded-full pointer-events-none animate-pulse-slow" style={{ animationDelay: '1s' }}></div>
      <div className="absolute top-[20%] right-[10%] w-[30%] h-[30%] bg-purple-500/20 blur-[100px] rounded-full pointer-events-none animate-pulse-slow" style={{ animationDelay: '2s' }}></div>

      <div className="w-full max-w-md animate-slide-up z-10">
        <div className="glass p-10 rounded-3xl">
          <div className="flex justify-center mb-6 relative">
            <div className="bg-gradient-to-tr from-blue-600 to-indigo-500 p-4 rounded-2xl text-white shadow-xl shadow-blue-500/30 rotate-3 hover:rotate-0 transition-transform duration-300">
              <LogIn size={32} />
              <Sparkles size={16} className="absolute -top-2 -right-2 text-yellow-300 animate-pulse" />
            </div>
          </div>
          <h1 className="text-3xl font-extrabold text-center mb-2 bg-gradient-to-r from-slate-800 to-slate-600 bg-clip-text text-transparent">
            Smart Campus
          </h1>
          <p className="text-center text-slate-500 mb-8 font-medium">
            Welcome back, please sign in.
          </p>
          
          {error && (
            <div className="mb-6 p-4 bg-red-500/10 text-red-600 rounded-xl flex items-center text-sm border border-red-500/20 animate-fade-in backdrop-blur-sm">
              <AlertCircle size={18} className="mr-2 flex-shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5 ml-1">
                Username or Email
              </label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck="false"
                className="w-full px-5 py-3.5 bg-white/50 border border-slate-200/60 rounded-xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500/50 outline-none transition-all placeholder-slate-400 backdrop-blur-sm font-medium"
                placeholder="e.g. amit.kulkarni@smartcampus.edu or faculty1"
              />
            </div>
            
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5 ml-1">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-5 py-3.5 bg-white/50 border border-slate-200/60 rounded-xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500/50 outline-none transition-all placeholder-slate-400 backdrop-blur-sm font-medium"
                placeholder="Enter your password"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold py-3.5 px-4 rounded-xl hover:from-blue-500 hover:to-indigo-500 shadow-lg shadow-blue-500/30 focus:ring-4 focus:ring-blue-500/30 transition-all disabled:opacity-70 disabled:cursor-not-allowed flex justify-center items-center group mt-2"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-3 border-white/30 border-t-white rounded-full animate-spin"></div>
              ) : (
                <span className="flex items-center">
                  Sign In 
                  <span className="ml-2 group-hover:translate-x-1 transition-transform">→</span>
                </span>
              )}
            </button>
          </form>

          <div className="mt-8 pt-5 border-t border-slate-200/50">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs text-slate-500 uppercase tracking-wider font-extrabold">Quick Demo Accounts</p>
              <span className="text-[10px] text-indigo-600 font-bold bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-100">
                Click to Auto-Fill
              </span>
            </div>

            <div className="space-y-2 text-xs text-slate-600 bg-white/60 p-4 rounded-2xl border border-white/80 shadow-sm backdrop-blur-md max-h-56 overflow-y-auto">
              
              {/* Standard Roles */}
              <div className="pb-2 border-b border-slate-200/60">
                <span className="font-extrabold text-slate-800 block mb-1.5 text-[11px] uppercase tracking-wider">
                  Students & Managers
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => fillCredentials('student1', 'password123')}
                    className="p-2 bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-300 rounded-xl text-left transition-all group active:scale-95 shadow-xs"
                  >
                    <div className="font-black text-slate-800 group-hover:text-blue-700">Student 1</div>
                    <div className="text-[10px] text-slate-400 font-mono">student1</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => fillCredentials('manager1', 'password123')}
                    className="p-2 bg-white hover:bg-purple-50 border border-slate-200 hover:border-purple-300 rounded-xl text-left transition-all group active:scale-95 shadow-xs"
                  >
                    <div className="font-black text-slate-800 group-hover:text-purple-700">Manager 1</div>
                    <div className="text-[10px] text-slate-400 font-mono">manager1</div>
                  </button>
                </div>
              </div>

              {/* Faculty Accounts */}
              <div className="pt-1.5">
                <span className="font-extrabold text-indigo-900 block mb-1.5 text-[11px] uppercase tracking-wider">
                  Faculty Members (Click any to Sign In):
                </span>
                <div className="space-y-1.5 text-[11px]">
                  {[
                    { name: "Dr. Amit Kulkarni", dept: "Computer Eng", email: "amit.kulkarni@smartcampus.edu", user: "faculty1" },
                    { name: "Prof. Neha Deshmukh", dept: "Info Tech", email: "neha.deshmukh@smartcampus.edu", user: "faculty2" },
                    { name: "Dr. Rahul Patil", dept: "AI & ML", email: "rahul.patil@smartcampus.edu", user: "faculty3" },
                    { name: "Prof. Sneha Joshi", dept: "Applied Sciences", email: "sneha.joshi@smartcampus.edu", user: "faculty4" }
                  ].map(fac => (
                    <button
                      key={fac.email}
                      type="button"
                      onClick={() => fillCredentials(fac.email, 'password123')}
                      className="w-full bg-white hover:bg-indigo-50/70 border border-slate-200/80 hover:border-indigo-300 p-2 rounded-xl text-left transition-all group active:scale-[0.98] shadow-xs flex items-center justify-between"
                    >
                      <div>
                        <div className="font-black text-slate-900 group-hover:text-indigo-900 flex items-center gap-1.5">
                          <span>{fac.name}</span>
                          <span className="text-[9px] font-bold text-indigo-600 bg-indigo-50 px-1.5 py-0.2 rounded border border-indigo-100">
                            {fac.dept}
                          </span>
                        </div>
                        <div className="text-slate-500 font-mono text-[10px] mt-0.5">
                          {fac.email}
                        </div>
                      </div>
                      <span className="text-[10px] font-extrabold text-indigo-600 group-hover:translate-x-0.5 transition-transform shrink-0 ml-2">
                        Use →
                      </span>
                    </button>
                  ))}
                </div>
              </div>

            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

