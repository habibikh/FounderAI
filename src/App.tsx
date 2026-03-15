/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Component, useState, useEffect, useCallback } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import { 
  Lightbulb, 
  Target, 
  Zap, 
  TrendingUp, 
  DollarSign, 
  Rocket, 
  Code, 
  Globe, 
  Briefcase,
  ChevronRight,
  Loader2,
  Sparkles,
  ArrowRight,
  Sun,
  Moon,
  User,
  LogOut,
  Settings,
  X,
  Shield,
  FileText,
  Mail,
  Copy,
  Download,
  Eye,
  EyeOff,
  Lock,
  CheckCircle2,
  CreditCard,
  Users,
  FileCheck,
  Upload,
  UserPlus,
  UserMinus,
  Search,
  Trash2,
  Clock,
  ShieldCheck,
  Ticket,
  Menu,
  AlertCircle,
  MessageCircle,
  MessageSquare
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  onAuthStateChanged, 
  signOut,
  User as FirebaseUser,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile
} from 'firebase/auth';
import toast, { Toaster } from 'react-hot-toast';
import { 
  doc, 
  getDoc, 
  setDoc, 
  onSnapshot,
  getDocFromServer
} from 'firebase/firestore';
import { auth, db } from './firebase';

// --- Types ---

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

const handleFirestoreError = (error: unknown, operationType: OperationType, path: string | null) => {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  // toast.error(`Permission denied: ${operationType} on ${path}`);
};

interface StartupIdea {
  startup_name: string;
  tagline: string;
  problem: string;
  solution: string;
  target_customers: string;
  product_features: string[];
  revenue_model: string;
  market_potential: string;
  marketing_strategy: string[];
  mvp_plan: string[];
  tech_stack_suggestion: string[];
  estimated_startup_cost: string;
  growth_strategy: string;
}

interface FormInputs {
  industry: string;
  targetAudience: string;
  budget: string;
  region: string;
  problemArea: string;
}

interface Coupon {
  code: string;
  discount: number;
  isActive: boolean;
}

interface AppConfig {
  privacy: string;
  terms: string;
  contact: string;
  paymentQRCodeUrl: string;
  monthlyCost: number;
  coupons?: Coupon[];
}

interface UserProfile {
  id: string;
  email: string;
  role: 'admin' | 'user';
  displayName: string;
  credits: number;
  subscriptionStatus: 'free' | 'pending' | 'paid';
  subscriptionExpiry?: string;
  paymentProofUrl?: string;
}

// --- Components ---

const Modal = ({ isOpen, onClose, title, children }: { isOpen: boolean, onClose: () => void, title: string, children: React.ReactNode }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        className="bg-white/90 dark:bg-gray-950/90 backdrop-blur-2xl w-full max-w-2xl rounded-[2.5rem] shadow-[0_32px_64px_-12px_rgba(0,0,0,0.3)] overflow-hidden border border-white/20 dark:border-white/10"
      >
        <div className="p-8 border-b border-gray-100 dark:border-white/5 flex justify-between items-center bg-white/50 dark:bg-white/5">
          <h3 className="text-2xl font-black tracking-tighter text-gray-900 dark:text-white">{title}</h3>
          <button onClick={onClose} className="p-3 hover:bg-gray-100 dark:hover:bg-white/10 rounded-2xl transition-all group">
            <X className="w-6 h-6 text-gray-400 group-hover:text-gray-900 dark:group-hover:text-white transition-colors" />
          </button>
        </div>
        <div className="p-8 max-h-[75vh] overflow-y-auto dark:text-gray-300 custom-scrollbar">
          {children}
        </div>
      </motion.div>
    </div>
  );
};

export class ErrorBoundary extends Component<{ children: React.ReactNode }, { hasError: boolean, error: any }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.error("Uncaught error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-gray-50 dark:bg-gray-950">
          <div className="max-w-md w-full p-10 bg-white dark:bg-gray-900 rounded-[3rem] shadow-2xl border border-gray-100 dark:border-gray-800 text-center space-y-6">
            <div className="w-20 h-20 bg-red-50 dark:bg-red-900/20 rounded-3xl flex items-center justify-center mx-auto text-red-600">
              <AlertCircle className="w-10 h-10" />
            </div>
            <h2 className="text-2xl font-black tracking-tight dark:text-white">Something went wrong</h2>
            <p className="text-gray-500 dark:text-gray-400 text-sm leading-relaxed">
              An unexpected error occurred. Please try refreshing the page or contact support if the issue persists.
            </p>
            <button 
              onClick={() => window.location.reload()}
              className="w-full bg-gray-900 dark:bg-white text-white dark:text-gray-900 py-4 rounded-2xl font-black uppercase tracking-widest text-xs hover:scale-[1.02] transition-transform"
            >
              Refresh Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

// --- App Component ---

export default function App() {
  const [inputs, setInputs] = useState<FormInputs>({
    industry: '',
    targetAudience: '',
    budget: '',
    region: '',
    problemArea: ''
  });
  const [loading, setLoading] = useState(false);
  const [idea, setIdea] = useState<StartupIdea | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // Auth & Profile
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);

  // App Config
  const [config, setConfig] = useState<AppConfig>({
    privacy: 'Our privacy policy ensures your data is safe...',
    terms: 'By using FoundersAI, you agree to our terms...',
    contact: 'Contact us at support@foundersai.com',
    paymentQRCodeUrl: 'https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=FoundersAI_Payment',
    monthlyCost: 2,
    coupons: []
  });
  const [activeModal, setActiveModal] = useState<'privacy' | 'terms' | 'contact' | 'admin' | 'auth' | 'pricing' | 'payment' | 'manage-users' | 'manage-payments' | 'manage-coupons' | 'profile' | 'support' | null>(null);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [newCoupon, setNewCoupon] = useState<Coupon>({ code: '', discount: 0, isActive: true });
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeIdeaTab, setActiveIdeaTab] = useState<'overview' | 'features' | 'market' | 'execution'>('overview');

  // Theme
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('theme') === 'dark' || 
        (!localStorage.getItem('theme') && window.matchMedia('(prefers-color-scheme: dark)').matches);
    }
    return false;
  });

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          // Fetch or create profile
          const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
          const isAdminEmail = firebaseUser.email === 'habibullah5997@gmail.com';
          
          if (userDoc.exists()) {
            const existingProfile = { ...userDoc.data(), id: userDoc.id } as UserProfile;
            
            // Check for subscription expiry
            let updatedProfile = { ...existingProfile };
            let needsUpdate = false;

            if (existingProfile.subscriptionStatus === 'paid' && existingProfile.subscriptionExpiry) {
              const expiryDate = new Date(existingProfile.subscriptionExpiry);
              if (expiryDate < new Date()) {
                updatedProfile.subscriptionStatus = 'free';
                updatedProfile.credits = 5; // Reset credits on expiry? Or keep what they had? Let's say reset to 5.
                needsUpdate = true;
              }
            }

            // Force admin role if email matches but role is 'user'
            if (isAdminEmail && existingProfile.role !== 'admin') {
              updatedProfile.role = 'admin';
              needsUpdate = true;
            }
            
            if (needsUpdate) {
              await setDoc(doc(db, 'users', firebaseUser.uid), updatedProfile);
              setProfile(updatedProfile);
            } else {
              setProfile(existingProfile);
            }
          } else {
            const newProfile: UserProfile = {
              id: firebaseUser.uid,
              email: firebaseUser.email || '',
              role: isAdminEmail ? 'admin' : 'user',
              displayName: firebaseUser.displayName || 'Entrepreneur',
              credits: 5,
              subscriptionStatus: 'free'
            };
            await setDoc(doc(db, 'users', firebaseUser.uid), newProfile);
            setProfile(newProfile);
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}`);
        }
      } else {
        setProfile(null);
      }
      setIsAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // Config Listener
  useEffect(() => {
    const unsubscribe = onSnapshot(doc(db, 'app_config', 'settings'), (docSnap) => {
      if (docSnap.exists()) {
        setConfig(docSnap.data() as AppConfig);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'app_config/settings');
    });
    return () => unsubscribe();
  }, []);

  // Test Connection
  useEffect(() => {
    const testConnection = async () => {
      try {
        await getDocFromServer(doc(db, 'app_config', 'settings'));
      } catch (error) {
        if (error instanceof Error && error.message.includes('the client is offline')) {
          console.error("Please check your Firebase configuration.");
        }
      }
    };
    testConnection();
  }, []);

  const handleGoogleLogin = async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      setActiveModal(null);
      toast.success("Logged in successfully!");
    } catch (err) {
      console.error(err);
      toast.error("Login failed. Please try again.");
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    try {
      if (authMode === 'signup') {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(userCredential.user, { displayName });
        toast.success("Account created successfully!");
      } else {
        await signInWithEmailAndPassword(auth, email, password);
        toast.success("Logged in successfully!");
      }
      setActiveModal(null);
      setEmail('');
      setPassword('');
      setDisplayName('');
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Authentication failed.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    toast.success("Logged out.");
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setInputs(prev => ({ ...prev, [name]: value }));
  };

  const copyToClipboard = () => {
    if (!idea) return;
    const text = `
Startup Name: ${idea.startup_name}
Tagline: ${idea.tagline}
Problem: ${idea.problem}
Solution: ${idea.solution}
Target Customers: ${idea.target_customers}
Revenue Model: ${idea.revenue_model}
Market Potential: ${idea.market_potential}
Estimated Cost: ${idea.estimated_startup_cost}
    `.trim();
    navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard!");
  };

  const downloadIdea = () => {
    if (!idea) return;
    const text = `
FOUNDERS AI STRATEGY: ${idea.startup_name}
==========================================
Tagline: ${idea.tagline}

PROBLEM:
${idea.problem}

SOLUTION:
${idea.solution}

TARGET CUSTOMERS:
${idea.target_customers}

CORE FEATURES:
${idea.product_features.map(f => `- ${f}`).join('\n')}

REVENUE MODEL:
${idea.revenue_model}

MARKET POTENTIAL:
${idea.market_potential}

TECH STACK:
${idea.tech_stack_suggestion.join(', ')}

MARKETING STRATEGY:
${idea.marketing_strategy.map(s => `- ${s}`).join('\n')}

MVP PLAN:
${idea.mvp_plan.map((p, i) => `${i+1}. ${p}`).join('\n')}

GROWTH STRATEGY:
${idea.growth_strategy}

ESTIMATED STARTUP COST:
${idea.estimated_startup_cost}
    `.trim();
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${idea.startup_name.replace(/\s+/g, '_')}_Strategy.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloading strategy...");
  };

  const [activeTab, setActiveTab] = useState<'strategy' | 'market' | 'execution'>('strategy');

  const generateIdea = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setActiveModal('auth');
      return;
    }

    if (profile?.subscriptionStatus === 'free' && profile.credits <= 0) {
      toast.error("You have run out of credits. Please upgrade to Pro!");
      setActiveModal('pricing');
      return;
    }

    setLoading(true);
    setError(null);
    setIdea(null);

    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) throw new Error("API Key not found");

      const ai = new GoogleGenAI({ apiKey });
      
      const prompt = `
        You are an expert startup advisor, venture capitalist, and product strategist.
        Generate a high-quality, realistic startup idea based on these inputs:
        - Industry: ${inputs.industry}
        - Target Audience: ${inputs.targetAudience}
        - Budget: ${inputs.budget}
        - Region: ${inputs.region}
        - Problem Area: ${inputs.problemArea}

        The idea must be practical, innovative, and aligned with real market opportunities.
        Focus on solving real-world problems. Avoid generic or unrealistic ideas.
        Ideas must be scalable and profitable.
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              startup_name: { type: Type.STRING },
              tagline: { type: Type.STRING },
              problem: { type: Type.STRING },
              solution: { type: Type.STRING },
              target_customers: { type: Type.STRING },
              product_features: { 
                type: Type.ARRAY,
                items: { type: Type.STRING }
              },
              revenue_model: { type: Type.STRING },
              market_potential: { type: Type.STRING },
              marketing_strategy: { 
                type: Type.ARRAY,
                items: { type: Type.STRING }
              },
              mvp_plan: { 
                type: Type.ARRAY,
                items: { type: Type.STRING }
              },
              tech_stack_suggestion: { 
                type: Type.ARRAY,
                items: { type: Type.STRING }
              },
              estimated_startup_cost: { type: Type.STRING },
              growth_strategy: { type: Type.STRING }
            },
            required: [
              "startup_name", "tagline", "problem", "solution", "target_customers", 
              "product_features", "revenue_model", "market_potential", 
              "marketing_strategy", "mvp_plan", "tech_stack_suggestion", 
              "estimated_startup_cost", "growth_strategy"
            ]
          }
        }
      });

      const result = JSON.parse(response.text || "{}") as StartupIdea;
      setIdea(result);
      
      // Decrement credits if free user
      if (profile && profile.subscriptionStatus === 'free') {
        const newCredits = Math.max(0, profile.credits - 1);
        await setDoc(doc(db, 'users', user.uid), { ...profile, credits: newCredits });
        setProfile({ ...profile, credits: newCredits });
      }

      toast.success("Strategy generated successfully!");
    } catch (err) {
      console.error(err);
      setError("Failed to generate idea. Please try again.");
      toast.error("Generation failed.");
    } finally {
      setLoading(false);
    }
  };

  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [pendingPayments, setPendingPayments] = useState<UserProfile[]>([]);

  const [userSearch, setUserSearch] = useState('');

  const fetchAllUsers = async () => {
    if (profile?.role !== 'admin') return;
    try {
      const { collection, getDocs } = await import('firebase/firestore');
      const querySnapshot = await getDocs(collection(db, 'users'));
      const users = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as UserProfile));
      setAllUsers(users);
      setPendingPayments(users.filter(u => u.subscriptionStatus === 'pending'));
    } catch (err) {
      console.error(err);
      toast.error("Failed to fetch users.");
    }
  };

  useEffect(() => {
    if (activeModal === 'admin' || activeModal === 'manage-users' || activeModal === 'manage-payments') {
      fetchAllUsers();
    }
  }, [activeModal]);

  const handlePromoteUser = async (userId: string, currentRole: 'admin' | 'user') => {
    try {
      const newRole = currentRole === 'admin' ? 'user' : 'admin';
      const userRef = doc(db, 'users', userId);
      await setDoc(userRef, { role: newRole }, { merge: true });
      toast.success(`User updated to ${newRole}`);
      fetchAllUsers();
    } catch (err) {
      console.error(err);
      toast.error("Failed to update user role.");
    }
  };

  const handleVerifyPayment = async (userId: string, approve: boolean) => {
    try {
      const userRef = doc(db, 'users', userId);
      if (approve) {
        const expiry = new Date();
        expiry.setMonth(expiry.getMonth() + 1);
        await setDoc(userRef, { 
          subscriptionStatus: 'paid', 
          subscriptionExpiry: expiry.toISOString(),
          credits: 999999 // Unlimited
        }, { merge: true });
        toast.success("Payment approved!");
      } else {
        await setDoc(userRef, { subscriptionStatus: 'free' }, { merge: true });
        toast.success("Payment rejected.");
      }
      fetchAllUsers();
    } catch (err) {
      console.error(err);
      toast.error("Failed to verify payment.");
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 800000) { // ~800KB limit for Firestore doc
      toast.error("Image too large. Please upload a smaller file.");
      return;
    }
    setProofFile(file);
  };

  const handlePaymentSubmit = async () => {
    if (!proofFile || !user) return;
    setIsUploading(true);

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64String = reader.result as string;
      try {
        await setDoc(doc(db, 'users', user.uid), { 
          paymentProofUrl: base64String,
          subscriptionStatus: 'pending'
        }, { merge: true });
        setProfile(prev => prev ? { ...prev, subscriptionStatus: 'pending', paymentProofUrl: base64String } : null);
        toast.success("Payment proof submitted! Waiting for admin verification.");
        setActiveModal(null);
        setProofFile(null);
      } catch (err) {
        console.error(err);
        toast.error("Failed to submit proof.");
      } finally {
        setIsUploading(false);
      }
    };
    reader.readAsDataURL(proofFile);
  };

  const handleQRCodeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 800000) {
      toast.error("Image too large.");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64String = reader.result as string;
      try {
        const newConfig = { ...config, paymentQRCodeUrl: base64String };
        await setDoc(doc(db, 'app_config', 'settings'), newConfig);
        setConfig(newConfig);
        toast.success("Payment QR Code updated!");
      } catch (err) {
        console.error(err);
        toast.error("Failed to upload QR code.");
      }
    };
    reader.readAsDataURL(file);
  };

  const applyCoupon = () => {
    if (!config.coupons) return;
    const found = config.coupons.find(c => c.code.toUpperCase() === couponCode.toUpperCase() && c.isActive);
    if (found) {
      setAppliedCoupon(found);
      toast.success(`Coupon applied! ${found.discount}% discount`);
    } else {
      toast.error("Invalid or expired coupon code");
    }
  };

  const addCoupon = async () => {
    if (!newCoupon.code || newCoupon.discount <= 0) return;
    const updatedCoupons = [...(config.coupons || []), { ...newCoupon, code: newCoupon.code.toUpperCase() }];
    const newConfig = { ...config, coupons: updatedCoupons };
    setConfig(newConfig);
    setNewCoupon({ code: '', discount: 0, isActive: true });
    if (profile?.role === 'admin') {
      try {
        await setDoc(doc(db, 'app_config', 'settings'), newConfig);
        toast.success("Coupon added and saved!");
      } catch (err) {
        toast.error("Failed to save coupon to server.");
      }
    }
  };

  const toggleCoupon = async (code: string) => {
    const updatedCoupons = config.coupons?.map(c => 
      c.code === code ? { ...c, isActive: !c.isActive } : c
    );
    const newConfig = { ...config, coupons: updatedCoupons };
    setConfig(newConfig);
    if (profile?.role === 'admin') {
      try {
        await setDoc(doc(db, 'app_config', 'settings'), newConfig);
        toast.success("Coupon status updated!");
      } catch (err) {
        toast.error("Failed to update coupon on server.");
      }
    }
  };

  const deleteCoupon = async (code: string) => {
    const updatedCoupons = config.coupons?.filter(c => c.code !== code);
    const newConfig = { ...config, coupons: updatedCoupons };
    setConfig(newConfig);
    if (profile?.role === 'admin') {
      try {
        await setDoc(doc(db, 'app_config', 'settings'), newConfig);
        toast.success("Coupon deleted!");
      } catch (err) {
        toast.error("Failed to delete coupon on server.");
      }
    }
  };

  const updateAppConfig = async (newConfig: AppConfig) => {
    if (profile?.role !== 'admin') return;
    try {
      await setDoc(doc(db, 'app_config', 'settings'), newConfig);
      setActiveModal(null);
      toast.success("Settings updated!");
    } catch (err) {
      console.error(err);
      handleFirestoreError(err, OperationType.WRITE, 'app_config/settings');
      toast.error("Failed to update settings.");
    }
  };

  return (
    <div className="min-h-screen bg-mesh bg-grid text-[#1A1A1A] dark:text-gray-100 font-sans selection:bg-emerald-100 dark:selection:bg-emerald-900 transition-colors duration-300 relative">
      <div className="bg-noise" />
      <Toaster position="top-center" />
      
      {/* Header */}
      <header className="glass sticky top-0 z-50 border-b border-gray-100 dark:border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-24 flex items-center justify-between">
          <div className="flex items-center gap-4 group cursor-pointer" onClick={() => { setIdea(null); setMobileMenuOpen(false); }}>
            <div className="w-12 h-12 bg-emerald-600 rounded-2xl flex items-center justify-center shadow-xl shadow-emerald-600/20 group-hover:scale-110 group-hover:rotate-3 transition-all duration-500">
              <Sparkles className="text-white w-7 h-7" />
            </div>
            <div className="hidden sm:block">
              <h1 className="text-2xl font-black tracking-tighter leading-none text-gray-900 dark:text-white">FoundersAI</h1>
              <span className="text-[10px] font-black text-emerald-600 uppercase tracking-[0.3em]">Strategist Pro</span>
            </div>
          </div>
          
          <div className="flex items-center gap-8">
            <nav className="hidden md:flex items-center gap-10">
              <button onClick={() => setActiveModal('pricing')} className="text-sm font-black uppercase tracking-widest text-gray-500 hover:text-emerald-600 transition-all">Pricing</button>
              <button onClick={() => setActiveModal('contact')} className="text-sm font-black uppercase tracking-widest text-gray-500 hover:text-emerald-600 transition-all">Support</button>
            </nav>

            <div className="h-8 w-px bg-gray-200 dark:bg-white/10 hidden md:block"></div>

            <div className="flex items-center gap-4">
              {user && profile && (
                <div className="hidden lg:flex items-center gap-2 bg-emerald-50 dark:bg-emerald-900/20 px-4 py-1.5 rounded-full border border-emerald-100 dark:border-emerald-800">
                  <Zap className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                    {profile.subscriptionStatus === 'paid' ? 'Unlimited' : `${profile.credits} Credits`}
                  </span>
                </div>
              )}
              
              <button 
                onClick={() => setDarkMode(!darkMode)}
                className="p-2.5 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-all"
              >
                {darkMode ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5 text-gray-500" />}
              </button>

              {isAuthReady && (
                user ? (
                  <div className="flex items-center gap-4">
                    {profile?.role === 'admin' && (
                      <button 
                        onClick={() => setActiveModal('admin')}
                        className="p-2.5 bg-gray-100 dark:bg-gray-800 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 rounded-xl transition-all text-emerald-600 hidden sm:block"
                      >
                        <Settings className="w-5 h-5" />
                      </button>
                    )}
                    <button 
                      onClick={() => setActiveModal('profile')}
                      className="flex items-center gap-3 pl-1 pr-3 py-1 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-full hover:shadow-md transition-all"
                    >
                      <div className="w-8 h-8 rounded-full bg-emerald-600 flex items-center justify-center text-white font-bold text-xs">
                        {profile?.displayName?.charAt(0) || 'U'}
                      </div>
                      <div className="hidden sm:block text-left">
                        <p className="text-[11px] font-bold leading-none">{profile?.displayName}</p>
                        <p className="text-[9px] text-gray-400 uppercase tracking-tighter">{profile?.role}</p>
                      </div>
                    </button>
                  </div>
                ) : (
                  <button 
                    onClick={() => setActiveModal('auth')}
                    className="bg-gray-900 dark:bg-emerald-600 text-white px-6 py-2.5 rounded-xl text-sm font-bold hover:bg-black dark:hover:bg-emerald-700 transition-all shadow-lg shadow-gray-200 dark:shadow-none flex items-center gap-2"
                  >
                    <User className="w-4 h-4" />
                    <span className="hidden sm:inline">Sign In</span>
                  </button>
                )
              )}

              <button 
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2.5 md:hidden hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-all"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden border-t border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-950 overflow-hidden"
            >
              <div className="px-4 py-6 space-y-4">
                <button 
                  onClick={() => { setActiveModal('pricing'); setMobileMenuOpen(false); }}
                  className="w-full text-left px-4 py-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-900 font-bold text-gray-600 dark:text-gray-300 flex items-center justify-between"
                >
                  Pricing
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button 
                  onClick={() => { setActiveModal('contact'); setMobileMenuOpen(false); }}
                  className="w-full text-left px-4 py-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-900 font-bold text-gray-600 dark:text-gray-300 flex items-center justify-between"
                >
                  Support
                  <ChevronRight className="w-4 h-4" />
                </button>
                {profile?.role === 'admin' && (
                  <button 
                    onClick={() => { setActiveModal('admin'); setMobileMenuOpen(false); }}
                    className="w-full text-left px-4 py-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-900 font-bold text-emerald-600 flex items-center justify-between"
                  >
                    Admin Settings
                    <ChevronRight className="w-4 h-4" />
                  </button>
                )}
                {user && profile && (
                  <div className="px-4 py-3 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl border border-emerald-100 dark:border-emerald-800 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Zap className="w-4 h-4 text-emerald-600" />
                      <span className="text-sm font-bold text-emerald-700 dark:text-emerald-400">Credits</span>
                    </div>
                    <span className="text-sm font-black text-emerald-700 dark:text-emerald-400">
                      {profile.subscriptionStatus === 'paid' ? 'Unlimited' : profile.credits}
                    </span>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
        <div className="grid lg:grid-cols-12 gap-16 lg:gap-24 items-start">
          
          {/* Left Column: Input Form */}
          <div className="lg:col-span-5 space-y-16">
            <div className="space-y-10">
              <div className="inline-flex items-center gap-3 px-4 py-1.5 bg-emerald-50 dark:bg-emerald-900/20 rounded-full border border-emerald-100 dark:border-emerald-800/50">
                <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-600">AI Strategy Engine v2.5</span>
              </div>
              <h2 className="text-6xl md:text-8xl font-black tracking-tighter text-gray-900 dark:text-white leading-[0.8] lg:leading-[0.8]">
                Architect <br /> your <span className="text-gradient">Future</span>.
              </h2>
              <p className="text-xl md:text-2xl text-gray-500 dark:text-gray-400 leading-relaxed max-w-md font-medium">
                Transform a simple constraint into a multi-million dollar strategy in seconds.
              </p>
            </div>

            <form onSubmit={generateIdea} className="bento-card p-10 md:p-14 shadow-2xl space-y-10 relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-600"></div>
              <div className="space-y-6">
                <div className="grid gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 ml-1">Industry Vertical</label>
                    <div className="relative group">
                      <Briefcase className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300 group-focus-within:text-emerald-500 transition-colors" />
                      <input
                        required
                        type="text"
                        name="industry"
                        placeholder="e.g. FinTech, HealthTech"
                        className="w-full pl-12 pr-4 py-4 rounded-2xl border border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:bg-white dark:focus:bg-gray-900 outline-none transition-all text-sm font-medium"
                        value={inputs.industry}
                        onChange={handleInputChange}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 ml-1">Target Audience</label>
                    <div className="relative group">
                      <Target className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300 group-focus-within:text-emerald-500 transition-colors" />
                      <input
                        required
                        type="text"
                        name="targetAudience"
                        placeholder="e.g. Gen Z, Small Businesses"
                        className="w-full pl-12 pr-4 py-4 rounded-2xl border border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:bg-white dark:focus:bg-gray-900 outline-none transition-all text-sm font-medium"
                        value={inputs.targetAudience}
                        onChange={handleInputChange}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 ml-1">Budget</label>
                      <div className="relative group">
                        <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300 group-focus-within:text-emerald-500 transition-colors" />
                        <select
                          name="budget"
                          className="w-full pl-12 pr-4 py-4 rounded-2xl border border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:bg-white dark:focus:bg-gray-900 outline-none transition-all text-sm font-medium appearance-none"
                          value={inputs.budget}
                          onChange={handleInputChange}
                        >
                          <option value="">Select</option>
                          <option value="Bootstrapped ($0 - $10k)">$0 - $10k</option>
                          <option value="Pre-Seed ($10k - $100k)">$10k - $100k</option>
                          <option value="Seed ($100k - $500k)">$100k - $500k</option>
                          <option value="Series A+ ($500k+)">$500k+</option>
                        </select>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 ml-1">Region</label>
                      <div className="relative group">
                        <Globe className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300 group-focus-within:text-emerald-500 transition-colors" />
                        <input
                          required
                          type="text"
                          name="region"
                          placeholder="Global"
                          className="w-full pl-12 pr-4 py-4 rounded-2xl border border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:bg-white dark:focus:bg-gray-900 outline-none transition-all text-sm font-medium"
                          value={inputs.region}
                          onChange={handleInputChange}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 ml-1">Problem Statement</label>
                    <textarea
                      required
                      name="problemArea"
                      rows={3}
                      placeholder="What pain point are you solving?"
                      className="w-full px-5 py-4 rounded-2xl border border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:bg-white dark:focus:bg-gray-900 outline-none transition-all text-sm font-medium resize-none"
                      value={inputs.problemArea}
                      onChange={handleInputChange}
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-emerald-600 text-white py-5 rounded-2xl font-black uppercase tracking-widest text-xs flex items-center justify-center gap-3 hover:bg-emerald-700 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-xl shadow-emerald-600/20 group"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Architecting...
                  </>
                ) : (
                  <>
                    {user ? "Generate Strategy" : "Sign In to Start"}
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </button>
            </form>

            {error && (
              <motion.div 
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/50 text-red-600 dark:text-red-400 rounded-2xl text-xs font-bold flex items-center gap-3"
              >
                <X className="w-4 h-4" />
                {error}
              </motion.div>
            )}
          </div>

          {/* Right Column: Results */}
          <div className="lg:col-span-7">
            <AnimatePresence mode="wait">
              {idea ? (
                <motion.div
                  key="result"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="space-y-8"
                >
                  {/* Hero Result Card */}
                  <div className="bento-card p-10 md:p-20 shadow-2xl relative overflow-hidden group border-emerald-500/10">
                    <div className="absolute top-0 right-0 p-8 md:p-12 flex gap-4 z-20">
                      <button 
                        onClick={copyToClipboard}
                        className="p-4 bg-white dark:bg-gray-800 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 text-gray-400 hover:text-emerald-600 rounded-2xl transition-all shadow-xl border border-gray-100 dark:border-white/5"
                        title="Copy to Clipboard"
                      >
                        <Copy className="w-6 h-6" />
                      </button>
                      <button 
                        onClick={downloadIdea}
                        className="p-4 bg-white dark:bg-gray-800 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 text-gray-400 hover:text-emerald-600 rounded-2xl transition-all shadow-xl border border-gray-100 dark:border-white/5"
                        title="Download Strategy"
                      >
                        <Download className="w-6 h-6" />
                      </button>
                    </div>
                    
                    <div className="absolute -top-40 -right-40 w-96 h-96 bg-emerald-500/10 blur-[120px] rounded-full group-hover:bg-emerald-500/20 transition-all duration-1000"></div>
                    <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-teal-500/10 blur-[120px] rounded-full group-hover:bg-teal-500/20 transition-all duration-1000"></div>

                    <div className="space-y-12 relative z-10">
                      <div className="space-y-6">
                        <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 rounded-full text-[10px] font-black uppercase tracking-[0.3em]">
                          <ShieldCheck className="w-3 h-3" />
                          Market Readiness: High
                        </div>
                        <h3 className="text-6xl md:text-9xl font-black tracking-tighter text-gray-900 dark:text-white leading-[0.8] lg:leading-[0.8]">
                          {idea.startup_name}
                        </h3>
                        <p className="text-2xl md:text-4xl text-emerald-600 dark:text-emerald-400 font-medium italic opacity-90 leading-tight max-w-2xl">
                          "{idea.tagline}"
                        </p>
                      </div>

                      <div className="grid md:grid-cols-2 gap-12 pt-12 border-t border-gray-100 dark:border-white/5">
                        <div className="space-y-5">
                          <div className="flex items-center gap-3 text-gray-400">
                            <div className="w-8 h-8 rounded-xl bg-gray-50 dark:bg-white/5 flex items-center justify-center">
                              <Target className="w-4 h-4" />
                            </div>
                            <span className="text-[10px] font-black uppercase tracking-[0.3em]">The Core Problem</span>
                          </div>
                          <p className="text-lg text-gray-600 dark:text-gray-400 leading-relaxed font-medium">{idea.problem}</p>
                        </div>
                        <div className="space-y-5">
                          <div className="flex items-center gap-3 text-emerald-500">
                            <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center">
                              <Zap className="w-4 h-4" />
                            </div>
                            <span className="text-[10px] font-black uppercase tracking-[0.3em]">The Disruption</span>
                          </div>
                          <p className="text-lg text-gray-600 dark:text-gray-400 leading-relaxed font-medium">{idea.solution}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Details Tabs */}
                  <div className="space-y-10">
                    <div className="flex p-1.5 bg-gray-100 dark:bg-white/5 rounded-[2rem] w-full max-w-2xl mx-auto border border-gray-200 dark:border-white/5">
                      {[
                        { id: 'strategy', label: 'Core Strategy', icon: Target },
                        { id: 'market', label: 'Market & Growth', icon: TrendingUp },
                        { id: 'execution', label: 'Execution Plan', icon: Rocket }
                      ].map((tab) => (
                        <button
                          key={tab.id}
                          onClick={() => setActiveTab(tab.id as any)}
                          className={`flex-1 flex items-center justify-center gap-3 py-4 rounded-[1.5rem] text-[10px] font-black uppercase tracking-widest transition-all ${
                            activeTab === tab.id 
                              ? 'bg-white dark:bg-emerald-600 text-gray-900 dark:text-white shadow-xl' 
                              : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'
                          }`}
                        >
                          <tab.icon className={`w-4 h-4 ${activeTab === tab.id ? 'text-emerald-500 dark:text-white' : ''}`} />
                          <span className="hidden sm:inline">{tab.label}</span>
                        </button>
                      ))}
                    </div>

                    <AnimatePresence mode="wait">
                      {activeTab === 'strategy' && (
                        <motion.div
                          key="strategy"
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -20 }}
                          className="grid md:grid-cols-2 gap-8 md:gap-10"
                        >
                          {/* Problem & Solution */}
                          <div className="md:col-span-2 bento-card p-10 md:p-16 shadow-xl space-y-12 group border-emerald-500/10">
                            <div className="grid md:grid-cols-2 gap-12">
                              <div className="space-y-6">
                                <div className="flex items-center gap-4">
                                  <div className="w-14 h-14 bg-red-50 dark:bg-red-900/20 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform duration-500">
                                    <Target className="w-7 h-7 text-red-500" />
                                  </div>
                                  <div>
                                    <h4 className="font-black text-sm uppercase tracking-[0.2em]">The Problem</h4>
                                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Pain Point Identified</p>
                                  </div>
                                </div>
                                <p className="text-xl text-gray-600 dark:text-gray-400 leading-relaxed font-medium">{idea.problem}</p>
                              </div>
                              <div className="space-y-6">
                                <div className="flex items-center gap-4">
                                  <div className="w-14 h-14 bg-emerald-50 dark:bg-emerald-900/20 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform duration-500">
                                    <Zap className="w-7 h-7 text-emerald-500" />
                                  </div>
                                  <div>
                                    <h4 className="font-black text-sm uppercase tracking-[0.2em]">The Solution</h4>
                                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Value Proposition</p>
                                  </div>
                                </div>
                                <p className="text-xl text-gray-600 dark:text-gray-400 leading-relaxed font-medium">{idea.solution}</p>
                              </div>
                            </div>
                          </div>

                          {/* Features */}
                          <div className="md:col-span-2 bento-card p-10 md:p-16 shadow-xl space-y-10 group">
                            <div className="flex items-center gap-4">
                              <div className="w-14 h-14 bg-amber-50 dark:bg-amber-900/20 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform duration-500">
                                <Lightbulb className="w-7 h-7 text-amber-500" />
                              </div>
                              <div>
                                <h4 className="font-black text-sm uppercase tracking-[0.2em]">Core Product Features</h4>
                                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">The MVP DNA</p>
                              </div>
                            </div>
                            <div className="grid sm:grid-cols-2 gap-8">
                              {idea.product_features.map((feature, i) => (
                                <div key={i} className="flex gap-6 p-6 bg-gray-50 dark:bg-white/5 rounded-3xl border border-gray-100 dark:border-white/5 hover:border-emerald-500/30 transition-all group/item">
                                  <div className="w-10 h-10 rounded-xl bg-white dark:bg-gray-900 flex items-center justify-center text-emerald-500 font-black shadow-sm group-hover/item:bg-emerald-500 group-hover/item:text-white transition-all">
                                    {i + 1}
                                  </div>
                                  <p className="text-base text-gray-600 dark:text-gray-400 leading-relaxed font-medium pt-1">{feature}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        </motion.div>
                      )}

                      {activeTab === 'market' && (
                        <motion.div
                          key="market"
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -20 }}
                          className="grid md:grid-cols-2 gap-8 md:gap-10"
                        >
                          {/* Market Potential */}
                          <div className="bento-card p-10 md:p-14 shadow-xl space-y-8 group">
                            <div className="flex items-center gap-4">
                              <div className="w-14 h-14 bg-blue-50 dark:bg-blue-900/20 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform duration-500">
                                <TrendingUp className="w-7 h-7 text-blue-500" />
                              </div>
                              <div>
                                <h4 className="font-black text-sm uppercase tracking-[0.2em]">Market Potential</h4>
                                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Opportunity Size</p>
                              </div>
                            </div>
                            <p className="text-lg text-gray-600 dark:text-gray-400 leading-relaxed font-medium">{idea.market_potential}</p>
                          </div>

                          {/* Revenue Model */}
                          <div className="bento-card p-10 md:p-14 shadow-xl space-y-8 group">
                            <div className="flex items-center gap-4">
                              <div className="w-14 h-14 bg-emerald-50 dark:bg-emerald-900/20 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform duration-500">
                                <DollarSign className="w-7 h-7 text-emerald-500" />
                              </div>
                              <div>
                                <h4 className="font-black text-sm uppercase tracking-[0.2em]">Revenue Model</h4>
                                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Monetization</p>
                              </div>
                            </div>
                            <p className="text-lg text-gray-600 dark:text-gray-400 leading-relaxed font-medium">{idea.revenue_model}</p>
                          </div>

                          {/* Marketing Strategy */}
                          <div className="md:col-span-2 bento-card p-10 md:p-16 shadow-xl space-y-10 group">
                            <div className="flex items-center gap-4">
                              <div className="w-14 h-14 bg-purple-50 dark:bg-purple-900/20 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform duration-500">
                                <Globe className="w-7 h-7 text-purple-500" />
                              </div>
                              <div>
                                <h4 className="font-black text-sm uppercase tracking-[0.2em]">Growth Engine</h4>
                                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">GTM Strategy</p>
                              </div>
                            </div>
                            <div className="grid sm:grid-cols-2 gap-8">
                              {idea.marketing_strategy.map((item, i) => (
                                <div key={i} className="flex items-start gap-5 p-6 bg-gray-50 dark:bg-white/5 rounded-3xl border border-gray-100 dark:border-white/5">
                                  <div className="w-10 h-10 rounded-xl bg-white dark:bg-gray-900 flex items-center justify-center text-purple-500 shadow-sm shrink-0">
                                    <ChevronRight className="w-6 h-6" />
                                  </div>
                                  <p className="text-base text-gray-600 dark:text-gray-400 leading-relaxed font-medium pt-1">{item}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        </motion.div>
                      )}

                      {activeTab === 'execution' && (
                        <motion.div
                          key="execution"
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -20 }}
                          className="space-y-10"
                        >
                          {/* MVP Roadmap */}
                          <div className="bg-gray-950 text-white p-12 md:p-20 rounded-[4rem] shadow-3xl border border-white/5 space-y-16 relative overflow-hidden group">
                            <div className="absolute -top-40 -right-40 w-[500px] h-[500px] bg-emerald-600/10 blur-[150px] rounded-full group-hover:bg-emerald-600/20 transition-all duration-1000"></div>
                            
                            <div className="grid md:grid-cols-2 gap-16 md:gap-32 relative z-10">
                              <div className="space-y-12">
                                <div className="flex items-center gap-5">
                                  <div className="w-16 h-16 bg-emerald-500/20 rounded-3xl flex items-center justify-center border border-emerald-500/20">
                                    <Rocket className="w-8 h-8 text-emerald-400" />
                                  </div>
                                  <div>
                                    <h4 className="text-4xl font-black tracking-tight">MVP Roadmap</h4>
                                    <p className="text-[10px] text-emerald-400 font-black uppercase tracking-[0.3em] mt-1">Phase 1 Execution</p>
                                  </div>
                                </div>
                                <div className="space-y-10">
                                  {idea.mvp_plan.map((step, i) => (
                                    <div key={i} className="flex gap-8 group/step">
                                      <div className="flex flex-col items-center gap-3">
                                        <div className="w-10 h-10 rounded-2xl bg-white/5 flex items-center justify-center text-emerald-400 font-mono font-black text-lg border border-white/10 group-hover/step:bg-emerald-500 group-hover/step:text-white transition-all duration-500">
                                          {i+1}
                                        </div>
                                        {i < idea.mvp_plan.length - 1 && <div className="w-px h-full bg-white/10 group-hover/step:bg-emerald-500/30 transition-colors"></div>}
                                      </div>
                                      <p className="text-lg text-gray-300 leading-relaxed font-medium pt-1.5">{step}</p>
                                    </div>
                                  ))}
                                </div>
                              </div>
                              <div className="space-y-16">
                                <div className="space-y-8">
                                  <div className="flex items-center gap-5">
                                    <div className="w-16 h-16 bg-emerald-500/20 rounded-3xl flex items-center justify-center border border-emerald-500/20">
                                      <TrendingUp className="w-8 h-8 text-emerald-400" />
                                    </div>
                                    <div>
                                      <h4 className="text-4xl font-black tracking-tight">Scale Strategy</h4>
                                      <p className="text-[10px] text-emerald-400 font-black uppercase tracking-[0.3em] mt-1">Long-term Vision</p>
                                    </div>
                                  </div>
                                  <p className="text-lg text-gray-300 leading-relaxed font-medium">{idea.growth_strategy}</p>
                                </div>
                                <div className="p-12 bg-white/5 rounded-[3rem] border border-white/10 backdrop-blur-xl shadow-2xl relative overflow-hidden group/cost">
                                  <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 to-transparent opacity-0 group-hover/cost:opacity-100 transition-opacity duration-500"></div>
                                  <div className="text-[10px] font-black uppercase tracking-[0.3em] text-emerald-400 mb-4 relative z-10">Estimated Capital Required</div>
                                  <div className="text-7xl font-black tracking-tighter relative z-10 text-white">{idea.estimated_startup_cost}</div>
                                  <p className="mt-5 text-[10px] text-white/40 font-medium italic relative z-10">Calculated based on current market rates and tech requirements.</p>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Tech Stack */}
                          <div className="bento-card p-10 md:p-14 shadow-xl space-y-8 group">
                            <div className="flex items-center gap-4">
                              <div className="w-14 h-14 bg-indigo-50 dark:bg-indigo-900/20 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform duration-500">
                                <Code className="w-7 h-7 text-indigo-500" />
                              </div>
                              <div>
                                <h4 className="font-black text-sm uppercase tracking-[0.2em]">Suggested Stack</h4>
                                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Technical Foundation</p>
                              </div>
                            </div>
                            <div className="flex flex-wrap gap-4">
                              {idea.tech_stack_suggestion.map((tech, i) => (
                                <span key={i} className="px-6 py-4 bg-gray-50 dark:bg-white/5 text-gray-700 dark:text-gray-200 rounded-2xl text-sm font-black border border-gray-100 dark:border-white/5 hover:border-emerald-500/30 transition-all">
                                  {tech}
                                </span>
                              ))}
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="placeholder"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="h-full min-h-[600px] border-2 border-dashed border-gray-200 dark:border-gray-800 rounded-[3rem] flex flex-col items-center justify-center p-12 text-center space-y-8"
                >
                  <div className="relative">
                    <div className="absolute inset-0 bg-emerald-500/20 blur-3xl rounded-full"></div>
                    <div className="relative w-24 h-24 bg-white dark:bg-gray-900 rounded-3xl flex items-center justify-center shadow-xl border border-gray-100 dark:border-gray-800">
                      <Briefcase className="w-12 h-12 text-emerald-600" />
                    </div>
                  </div>
                  <div className="space-y-3 max-w-sm">
                    <h3 className="text-2xl font-black tracking-tight text-gray-900 dark:text-white">Ready for your next venture?</h3>
                    <p className="text-gray-500 dark:text-gray-400 font-medium leading-relaxed">Fill out the form on the left to generate a comprehensive startup strategy tailored to your market.</p>
                  </div>
                  <div className="flex gap-4">
                    <div className="flex -space-x-3">
                      {[1,2,3,4].map(i => (
                        <div key={i} className="w-10 h-10 rounded-full border-2 border-white dark:border-gray-950 bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-[10px] font-bold">
                          {String.fromCharCode(64 + i)}
                        </div>
                      ))}
                    </div>
                    <div className="text-left">
                      <p className="text-xs font-black text-gray-900 dark:text-white">Join 2,000+ Founders</p>
                      <p className="text-[10px] text-gray-400 font-medium">Architecting their future today.</p>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </main>

      {/* Floating Support Button */}
      <button 
        onClick={() => setActiveModal('contact')}
        className="fixed bottom-8 right-8 z-[60] w-16 h-16 bg-emerald-600 text-white rounded-2xl shadow-2xl shadow-emerald-600/40 flex items-center justify-center hover:scale-110 active:scale-95 transition-all group"
      >
        <MessageCircle className="w-8 h-8 group-hover:rotate-12 transition-transform" />
        <div className="absolute right-full mr-4 px-4 py-2 bg-gray-900 text-white text-[10px] font-black uppercase tracking-widest rounded-xl opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none shadow-xl">
          Need Help?
        </div>
      </button>

      {/* Footer */}
      <footer className="border-t border-gray-200 dark:border-white/5 bg-white dark:bg-gray-950 py-20 mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-12 mb-16">
            <div className="col-span-2 space-y-6">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-emerald-600 rounded-xl flex items-center justify-center">
                  <Sparkles className="text-white w-5 h-5" />
                </div>
                <span className="font-black text-xl tracking-tighter text-gray-900 dark:text-white uppercase">FoundersAI</span>
              </div>
              <p className="text-gray-500 dark:text-gray-400 max-w-sm font-medium leading-relaxed">
                The world's most advanced AI startup strategist. Architecting the next generation of unicorns, one strategy at a time.
              </p>
            </div>
            <div className="space-y-6">
              <h4 className="text-[10px] font-black uppercase tracking-[0.3em] text-gray-400">Platform</h4>
              <ul className="space-y-4">
                <li><button onClick={() => setActiveModal('pricing')} className="text-sm font-bold text-gray-500 hover:text-emerald-600 transition-colors">Pricing Plans</button></li>
                <li><button onClick={() => setActiveModal('auth')} className="text-sm font-bold text-gray-500 hover:text-emerald-600 transition-colors">Get Started</button></li>
                <li><button onClick={() => setActiveModal('contact')} className="text-sm font-bold text-gray-500 hover:text-emerald-600 transition-colors">Support Center</button></li>
              </ul>
            </div>
            <div className="space-y-6">
              <h4 className="text-[10px] font-black uppercase tracking-[0.3em] text-gray-400">Legal</h4>
              <ul className="space-y-4">
                <li><button onClick={() => setActiveModal('privacy')} className="text-sm font-bold text-gray-500 hover:text-emerald-600 transition-colors">Privacy Policy</button></li>
                <li><button onClick={() => setActiveModal('terms')} className="text-sm font-bold text-gray-500 hover:text-emerald-600 transition-colors">Terms of Service</button></li>
                <li><button onClick={() => setActiveModal('contact')} className="text-sm font-bold text-gray-500 hover:text-emerald-600 transition-colors">Cookie Policy</button></li>
              </ul>
            </div>
          </div>
          <div className="pt-12 border-t border-gray-100 dark:border-white/5 flex flex-col md:flex-row justify-between items-center gap-6">
            <p className="text-xs text-gray-400 font-medium">© 2026 FoundersAI Strategist. All rights reserved. Built for visionaries.</p>
            <div className="flex gap-8">
              <div className="flex items-center gap-2 text-gray-400">
                <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
                <span className="text-[10px] font-black uppercase tracking-widest">System Operational</span>
              </div>
            </div>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <Modal isOpen={activeModal === 'profile'} onClose={() => setActiveModal(null)} title="Account Settings">
        <div className="space-y-8">
          <div className="flex items-center gap-6 p-6 bg-gray-50 dark:bg-gray-800/50 rounded-3xl border border-gray-100 dark:border-gray-800">
            <div className="w-20 h-20 rounded-2xl bg-emerald-600 flex items-center justify-center text-white font-black text-3xl shadow-lg shadow-emerald-600/20">
              {profile?.displayName?.charAt(0) || 'U'}
            </div>
            <div className="space-y-1">
              <h4 className="font-black text-xl tracking-tight">{profile?.displayName}</h4>
              <p className="text-sm text-gray-400 font-medium">{profile?.email}</p>
              <div className="flex gap-2 mt-2">
                <span className="text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600">
                  {profile?.role}
                </span>
                <span className={`text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full ${profile?.subscriptionStatus === 'paid' ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-600' : 'bg-gray-200 dark:bg-gray-700 text-gray-500'}`}>
                  {profile?.subscriptionStatus}
                </span>
              </div>
            </div>
          </div>

          <div className="grid gap-4">
            <div className="p-6 bg-white dark:bg-gray-900 rounded-[2rem] border border-gray-100 dark:border-gray-800 flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center text-emerald-600">
                  <Zap className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs font-black uppercase tracking-widest text-gray-400 mb-0.5">Usage Credits</p>
                  <p className="text-lg font-black">{profile?.subscriptionStatus === 'paid' ? 'Unlimited' : `${profile?.credits} Remaining`}</p>
                </div>
              </div>
              {profile?.subscriptionStatus === 'free' && (
                <button 
                  onClick={() => setActiveModal('pricing')}
                  className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-700 transition-all"
                >
                  Upgrade
                </button>
              )}
            </div>

            {profile?.role === 'admin' && (
              <button 
                onClick={() => setActiveModal('admin')}
                className="w-full p-6 bg-white dark:bg-gray-900 rounded-[2rem] border border-gray-100 dark:border-gray-800 flex items-center gap-4 hover:border-emerald-500 transition-all group shadow-sm"
              >
                <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-900/20 flex items-center justify-center text-purple-600 group-hover:bg-emerald-50 dark:group-hover:bg-emerald-900/20 group-hover:text-emerald-600 transition-all">
                  <Settings className="w-6 h-6" />
                </div>
                <div className="text-left">
                  <p className="text-sm font-black uppercase tracking-widest">Admin Control</p>
                  <p className="text-xs text-gray-400 font-medium">Manage users, payments & coupons</p>
                </div>
              </button>
            )}

            <button 
              onClick={handleLogout}
              className="w-full p-6 bg-white dark:bg-gray-900 rounded-[2rem] border border-gray-100 dark:border-gray-800 flex items-center gap-4 hover:border-red-500 transition-all group shadow-sm"
            >
              <div className="w-12 h-12 rounded-2xl bg-red-50 dark:bg-red-900/20 flex items-center justify-center text-red-600 group-hover:bg-red-100 dark:group-hover:bg-red-900/40 transition-all">
                <LogOut className="w-6 h-6" />
              </div>
              <div className="text-left">
                <p className="text-sm font-black uppercase tracking-widest">Sign Out</p>
                <p className="text-xs text-gray-400 font-medium">Securely exit your session</p>
              </div>
            </button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={activeModal === 'privacy'} onClose={() => setActiveModal(null)} title="Privacy Policy">
        <div className="flex items-center gap-3 mb-6 text-emerald-600">
          <Shield className="w-8 h-8" />
          <span className="text-lg font-bold">Data Protection</span>
        </div>
        {config.privacy}
      </Modal>

      <Modal isOpen={activeModal === 'terms'} onClose={() => setActiveModal(null)} title="Terms of Service">
        <div className="flex items-center gap-4 mb-8 text-blue-600">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xl font-black tracking-tight">Usage Agreement</h3>
            <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Legal & Compliance</p>
          </div>
        </div>
        <div className="p-8 bg-gray-50 dark:bg-gray-800/50 rounded-[2rem] border border-gray-100 dark:border-gray-800 shadow-inner max-h-[60vh] overflow-y-auto">
          <div className="prose dark:prose-invert prose-sm max-w-none">
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed whitespace-pre-wrap font-medium">
              {config.terms}
            </p>
          </div>
        </div>
        <div className="mt-8 flex justify-center">
          <button 
            onClick={() => setActiveModal(null)}
            className="px-8 py-3 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-xl text-xs font-black uppercase tracking-widest hover:scale-105 transition-all"
          >
            I Understand
          </button>
        </div>
      </Modal>

      <Modal isOpen={activeModal === 'contact'} onClose={() => setActiveModal(null)} title="Contact Us">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4 text-purple-600">
            <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-900/20 flex items-center justify-center">
              <Mail className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-xl font-black tracking-tight">Get in Touch</h3>
              <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Support & Inquiries</p>
            </div>
          </div>
          {profile?.role === 'admin' && (
            <button 
              onClick={() => setActiveModal('admin')}
              className="p-3 bg-gray-100 dark:bg-gray-800 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 rounded-xl transition-all text-emerald-600"
              title="Edit Contact Info"
            >
              <Settings className="w-5 h-5" />
            </button>
          )}
        </div>
        <div className="p-8 bg-gray-50 dark:bg-gray-800/50 rounded-[2rem] border border-gray-100 dark:border-gray-800 shadow-inner">
          <p className="text-gray-600 dark:text-gray-300 leading-relaxed whitespace-pre-wrap font-medium">
            {config.contact}
          </p>
        </div>
        <div className="mt-8 flex justify-center">
          <button 
            onClick={() => setActiveModal(null)}
            className="px-8 py-3 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-xl text-xs font-black uppercase tracking-widest hover:scale-105 transition-all"
          >
            Close
          </button>
        </div>
      </Modal>
      <Modal isOpen={activeModal === 'auth'} onClose={() => setActiveModal(null)} title={authMode === 'login' ? "Welcome Back" : "Start Building"}>
        <div className="space-y-8">
          <div className="flex p-1.5 bg-gray-100 dark:bg-gray-800 rounded-2xl">
            <button 
              onClick={() => setAuthMode('login')}
              className={`flex-1 py-3 text-xs font-black uppercase tracking-widest rounded-xl transition-all ${authMode === 'login' ? 'bg-white dark:bg-gray-700 shadow-md text-emerald-600' : 'text-gray-400'}`}
            >
              Login
            </button>
            <button 
              onClick={() => setAuthMode('signup')}
              className={`flex-1 py-3 text-xs font-black uppercase tracking-widest rounded-xl transition-all ${authMode === 'signup' ? 'bg-white dark:bg-gray-700 shadow-md text-emerald-600' : 'text-gray-400'}`}
            >
              Sign Up
            </button>
          </div>

          <form onSubmit={handleEmailAuth} className="space-y-5">
            {authMode === 'signup' && (
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-1">Full Name</label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300" />
                  <input 
                    required
                    type="text"
                    className="w-full pl-12 pr-4 py-4 rounded-2xl border border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all text-sm"
                    placeholder="John Doe"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                  />
                </div>
              </div>
            )}
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-1">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300" />
                <input 
                  required
                  type="email"
                  className="w-full pl-12 pr-4 py-4 rounded-2xl border border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all text-sm"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-1">Password</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300" />
                <input 
                  required
                  type={showPassword ? "text" : "password"}
                  className="w-full pl-12 pr-12 py-4 rounded-2xl border border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all text-sm"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button 
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-300 hover:text-emerald-600 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button 
              type="submit"
              disabled={authLoading}
              className="w-full bg-emerald-600 text-white py-5 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-600/20 disabled:opacity-50"
            >
              {authLoading ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : (authMode === 'login' ? "Enter Workspace" : "Create Account")}
            </button>
          </form>

          <div className="relative py-2">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-100 dark:border-gray-800"></div></div>
            <div className="relative flex justify-center text-[10px] font-black uppercase tracking-widest"><span className="bg-white dark:bg-gray-900 px-4 text-gray-400">Social Access</span></div>
          </div>

          <button 
            onClick={handleGoogleLogin}
            className="w-full bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 text-gray-700 dark:text-gray-200 py-4 rounded-2xl font-bold flex items-center justify-center gap-3 hover:bg-gray-50 dark:hover:bg-gray-700 transition-all shadow-sm"
          >
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-5 h-5" alt="Google" />
            <span className="text-sm">Continue with Google</span>
          </button>
        </div>
      </Modal>

      <Modal isOpen={activeModal === 'admin'} onClose={() => setActiveModal(null)} title="Admin Control Center">
        <div className="space-y-8">
          <div className="grid grid-cols-3 gap-4">
            {[
              { id: 'manage-users', icon: Users, label: 'Users', color: 'emerald' },
              { id: 'manage-payments', icon: FileCheck, label: 'Payments', color: 'blue', badge: pendingPayments.length },
              { id: 'manage-coupons', icon: Ticket, label: 'Coupons', color: 'purple' }
            ].map((item) => (
              <button 
                key={item.id}
                onClick={() => setActiveModal(item.id as any)}
                className="p-6 bg-gray-50 dark:bg-gray-800/50 rounded-[2rem] border border-gray-100 dark:border-gray-800 hover:border-emerald-500 transition-all flex flex-col items-center gap-3 group relative shadow-sm"
              >
                <div className={`w-12 h-12 rounded-2xl bg-${item.color}-50 dark:bg-${item.color}-900/20 flex items-center justify-center text-${item.color}-600 group-hover:scale-110 transition-transform`}>
                  <item.icon className="w-6 h-6" />
                </div>
                <span className="text-[10px] font-black uppercase tracking-widest text-gray-500 group-hover:text-gray-900 dark:group-hover:text-white transition-colors">{item.label}</span>
                {item.badge ? (
                  <span className="absolute top-4 right-4 bg-red-500 text-white text-[8px] font-black px-1.5 py-0.5 rounded-full shadow-lg shadow-red-500/20">
                    {item.badge}
                  </span>
                ) : null}
              </button>
            ))}
          </div>

          <div className="space-y-6 pt-8 border-t border-gray-100 dark:border-gray-800">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-gray-400">
                <Settings className="w-4 h-4" />
              </div>
              <h4 className="text-xs font-black uppercase tracking-widest text-gray-400">Global Configuration</h4>
            </div>

            <div className="grid gap-6">
              <div className="p-6 bg-white dark:bg-gray-900 rounded-[2rem] border border-gray-100 dark:border-gray-800 shadow-sm space-y-4">
                <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-1">Payment Gateway QR</label>
                <div className="flex items-center gap-6">
                  <div className="w-24 h-24 rounded-2xl border border-gray-100 dark:border-gray-800 p-2 bg-white flex items-center justify-center">
                    <img src={config.paymentQRCodeUrl} alt="QR" className="w-full h-full object-contain" />
                  </div>
                  <label className="cursor-pointer px-6 py-3 bg-gray-100 dark:bg-gray-800 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-600 hover:text-white transition-all">
                    Update Image
                    <input type="file" accept="image/*" className="hidden" onChange={handleQRCodeUpload} />
                  </label>
                </div>
              </div>

              <div className="p-6 bg-white dark:bg-gray-900 rounded-[2rem] border border-gray-100 dark:border-gray-800 shadow-sm space-y-4">
                <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-1">Subscription Pricing ($)</label>
                <div className="relative">
                  <span className="absolute left-5 top-1/2 -translate-y-1/2 font-black text-gray-400">$</span>
                  <input 
                    type="number" 
                    className="w-full pl-10 pr-4 py-4 rounded-2xl border border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30 font-black text-lg outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
                    value={config.monthlyCost}
                    onChange={(e) => setConfig({ ...config, monthlyCost: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div className="p-6 bg-white dark:bg-gray-900 rounded-[2rem] border border-gray-100 dark:border-gray-800 shadow-sm space-y-4">
                <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-1">Privacy Policy (Markdown)</label>
                <textarea 
                  className="w-full px-5 py-4 rounded-2xl border border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30 text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-500 transition-all h-32 resize-none"
                  value={config.privacy}
                  onChange={(e) => setConfig({...config, privacy: e.target.value})}
                  placeholder="Enter privacy policy text..."
                />
              </div>

              <div className="p-6 bg-white dark:bg-gray-900 rounded-[2rem] border border-gray-100 dark:border-gray-800 shadow-sm space-y-4">
                <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-1">Terms of Service (Markdown)</label>
                <textarea 
                  className="w-full px-5 py-4 rounded-2xl border border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30 text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-500 transition-all h-32 resize-none"
                  value={config.terms}
                  onChange={(e) => setConfig({...config, terms: e.target.value})}
                  placeholder="Enter terms of service text..."
                />
              </div>

              <div className="p-6 bg-white dark:bg-gray-900 rounded-[2rem] border border-gray-100 dark:border-gray-800 shadow-sm space-y-4">
                <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-1">Contact Information</label>
                <textarea 
                  className="w-full px-5 py-4 rounded-2xl border border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30 text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-500 transition-all h-32 resize-none"
                  value={config.contact}
                  onChange={(e) => setConfig({...config, contact: e.target.value})}
                  placeholder="Enter contact information..."
                />
              </div>

              <button 
                onClick={() => updateAppConfig(config)}
                className="w-full bg-emerald-600 text-white py-5 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-emerald-700 shadow-xl shadow-emerald-600/20 transition-all"
              >
                Save System Changes
              </button>
            </div>
          </div>
        </div>
      </Modal>

      {/* Floating Support Button */}
      <motion.button
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setActiveModal('support')}
        className="fixed bottom-8 right-8 z-50 w-16 h-16 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-2xl shadow-2xl flex items-center justify-center group overflow-hidden"
      >
        <motion.div
          animate={{ rotate: [0, 15, -15, 0] }}
          transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
        >
          <MessageCircle className="w-7 h-7" />
        </motion.div>
        <div className="absolute inset-0 bg-gradient-to-tr from-emerald-500/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
      </motion.button>

      <Modal isOpen={activeModal === 'support'} onClose={() => setActiveModal(null)} title="Founder Support">
        <div className="space-y-8">
          <div className="p-8 bg-emerald-50 dark:bg-emerald-900/10 rounded-[2.5rem] border border-emerald-100 dark:border-emerald-800/50 text-center space-y-4">
            <div className="w-16 h-16 bg-emerald-600 rounded-2xl flex items-center justify-center mx-auto text-white shadow-lg shadow-emerald-600/20">
              <Zap className="w-8 h-8" />
            </div>
            <h4 className="text-xl font-black tracking-tight text-gray-900 dark:text-white">Need help scaling?</h4>
            <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
              Our AI strategists and human founders are here to help you navigate the early stages of your startup journey.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button 
              onClick={() => setActiveModal('contact')}
              className="p-6 bg-white dark:bg-gray-900 rounded-3xl border border-gray-100 dark:border-gray-800 hover:border-emerald-500 transition-all group text-left"
            >
              <Mail className="w-6 h-6 text-gray-400 group-hover:text-emerald-600 mb-4 transition-colors" />
              <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-1">Contact Info</p>
              <p className="text-sm font-bold dark:text-white truncate">{config.contact}</p>
            </button>
            <div className="p-6 bg-white dark:bg-gray-900 rounded-3xl border border-gray-100 dark:border-gray-800 hover:border-emerald-500 transition-all group">
              <MessageSquare className="w-6 h-6 text-gray-400 group-hover:text-emerald-600 mb-4 transition-colors" />
              <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-1">Live Chat</p>
              <p className="text-sm font-bold dark:text-white">Available for Pro</p>
            </div>
          </div>

          <div className="p-6 bg-gray-50 dark:bg-gray-800/50 rounded-3xl border border-gray-100 dark:border-gray-800">
            <h5 className="text-xs font-black uppercase tracking-widest text-gray-400 mb-4">Frequently Asked</h5>
            <div className="space-y-4">
              {[
                "How do I export my startup plan?",
                "Can I use these ideas for funding?",
                "How accurate is the market data?",
                "What's included in the Pro plan?"
              ].map((q, i) => (
                <button key={i} className="w-full flex items-center justify-between text-left group">
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-400 group-hover:text-gray-900 dark:group-hover:text-white transition-colors">{q}</span>
                  <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-emerald-500 group-hover:translate-x-1 transition-all" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </Modal>

      <Modal isOpen={activeModal === 'manage-coupons'} onClose={() => setActiveModal('admin')} title="Coupon Management">
        <div className="space-y-8">
          <div className="p-6 bg-emerald-50/50 dark:bg-emerald-900/10 rounded-[2rem] border border-emerald-100/50 dark:border-emerald-800/50 space-y-6">
            <h5 className="text-[10px] font-black uppercase tracking-widest text-emerald-600 ml-1">Generate New Code</h5>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-[9px] font-black uppercase tracking-widest text-gray-400 ml-1">Code</label>
                <input 
                  type="text" 
                  placeholder="SAVE50" 
                  className="w-full px-5 py-4 rounded-2xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm font-black uppercase tracking-widest outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
                  value={newCoupon.code}
                  onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })}
                />
              </div>
              <div className="space-y-2">
                <label className="text-[9px] font-black uppercase tracking-widest text-gray-400 ml-1">Discount %</label>
                <input 
                  type="number" 
                  placeholder="50" 
                  className="w-full px-5 py-4 rounded-2xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm font-black outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
                  value={newCoupon.discount || ''}
                  onChange={(e) => setNewCoupon({ ...newCoupon, discount: Number(e.target.value) })}
                />
              </div>
            </div>
            <button 
              onClick={addCoupon}
              className="w-full bg-emerald-600 text-white py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-600/20"
            >
              Create Coupon
            </button>
          </div>

          <div className="space-y-3 max-h-[40vh] overflow-y-auto pr-2">
            {config.coupons?.map(c => (
              <div key={c.code} className="flex items-center justify-between p-5 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-900/20 flex items-center justify-center text-purple-600">
                    <Ticket className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-black text-sm tracking-tight">{c.code}</p>
                    <p className="text-[10px] font-black uppercase tracking-widest text-emerald-600">{c.discount}% OFF</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => toggleCoupon(c.code)}
                    className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${c.isActive ? 'bg-amber-50 text-amber-600 hover:bg-amber-100' : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'}`}
                  >
                    {c.isActive ? 'Disable' : 'Enable'}
                  </button>
                  <button 
                    onClick={() => deleteCoupon(c.code)}
                    className="p-1.5 text-red-400 hover:text-red-600 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Modal>

      <Modal isOpen={activeModal === 'manage-users'} onClose={() => setActiveModal('admin')} title="User Directory">
        <div className="space-y-6">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input 
              type="text" 
              placeholder="Search by email or name..." 
              className="w-full pl-12 pr-4 py-4 rounded-2xl border border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30 text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
            />
          </div>
          <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-2">
            {allUsers.filter(u => 
              u.email.toLowerCase().includes(userSearch.toLowerCase()) || 
              u.displayName.toLowerCase().includes(userSearch.toLowerCase())
            ).map(u => (
              <div key={u.id} className="flex items-center justify-between p-5 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center text-emerald-600 font-black text-xs">
                    {u.displayName.charAt(0)}
                  </div>
                  <div>
                    <p className="font-black text-sm tracking-tight">{u.displayName}</p>
                    <p className="text-[10px] text-gray-400 font-medium">{u.email}</p>
                    <div className="flex gap-2 mt-1.5">
                      <span className={`text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${u.role === 'admin' ? 'bg-purple-100 text-purple-600' : 'bg-gray-100 text-gray-500'}`}>
                        {u.role}
                      </span>
                      <span className={`text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${u.subscriptionStatus === 'paid' ? 'bg-emerald-100 text-emerald-600' : u.subscriptionStatus === 'pending' ? 'bg-amber-100 text-amber-600' : 'bg-gray-100 text-gray-500'}`}>
                        {u.subscriptionStatus}
                      </span>
                    </div>
                  </div>
                </div>
                {u.email !== 'habibullah5997@gmail.com' && (
                  <button 
                    onClick={() => handlePromoteUser(u.id, u.role)}
                    className="p-2 text-gray-400 hover:text-emerald-600 transition-colors"
                    title={u.role === 'admin' ? 'Demote to User' : 'Promote to Admin'}
                  >
                    {u.role === 'admin' ? <UserMinus className="w-5 h-5" /> : <UserPlus className="w-5 h-5" />}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </Modal>

      <Modal isOpen={activeModal === 'manage-payments'} onClose={() => setActiveModal('admin')} title="Payment Verification">
        <div className="space-y-6">
          {pendingPayments.length === 0 ? (
            <div className="text-center py-16 space-y-4">
              <div className="w-16 h-16 rounded-full bg-gray-50 dark:bg-gray-800 flex items-center justify-center mx-auto text-gray-300">
                <FileCheck className="w-8 h-8" />
              </div>
              <p className="text-xs font-black uppercase tracking-widest text-gray-400">All caught up! No pending payments.</p>
            </div>
          ) : (
            <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
              {pendingPayments.map(u => (
                <div key={u.id} className="p-6 bg-white dark:bg-gray-900 rounded-[2rem] border border-gray-100 dark:border-gray-800 shadow-sm space-y-6">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-900/20 flex items-center justify-center text-amber-600">
                        <Clock className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="font-black text-sm tracking-tight">{u.displayName}</p>
                        <p className="text-[10px] text-gray-400 font-medium">{u.email}</p>
                      </div>
                    </div>
                    <span className="bg-amber-100 dark:bg-amber-900/30 text-amber-600 text-[8px] font-black px-2 py-1 rounded-full uppercase tracking-widest">Pending</span>
                  </div>
                  
                  {u.paymentProofUrl && (
                    <div className="space-y-3">
                      <p className="text-[9px] font-black uppercase tracking-widest text-gray-400 ml-1">Transaction Proof</p>
                      <div className="relative group cursor-zoom-in">
                        <img src={u.paymentProofUrl} alt="Proof" className="w-full max-h-64 object-contain rounded-2xl border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50" />
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-colors rounded-2xl" />
                      </div>
                    </div>
                  )}

                  <div className="flex gap-3">
                    <button 
                      onClick={() => handleVerifyPayment(u.id, true)}
                      className="flex-1 bg-emerald-600 text-white py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-700 shadow-lg shadow-emerald-600/20 transition-all"
                    >
                      Approve Access
                    </button>
                    <button 
                      onClick={() => handleVerifyPayment(u.id, false)}
                      className="flex-1 bg-red-50 dark:bg-red-900/10 text-red-600 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-red-100 dark:hover:bg-red-900/20 transition-all"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Modal>

      <Modal isOpen={activeModal === 'pricing'} onClose={() => setActiveModal(null)} title="Upgrade to Pro">
        <div className="space-y-10">
          <div className="text-center space-y-4">
            <div className="inline-block px-3 py-1 bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 rounded-full text-[10px] font-black uppercase tracking-widest mb-2">
              Most Popular
            </div>
            <div className="flex items-center justify-center gap-3">
              {appliedCoupon ? (
                <>
                  <h4 className="text-5xl font-black tracking-tighter text-gray-900 dark:text-white">${(config.monthlyCost * (1 - appliedCoupon.discount / 100)).toFixed(2)}</h4>
                  <span className="text-xl line-through text-gray-300 font-bold">${config.monthlyCost}</span>
                </>
              ) : (
                <h4 className="text-5xl font-black tracking-tighter text-gray-900 dark:text-white">${config.monthlyCost}</h4>
              )}
              <span className="text-lg font-bold text-gray-400">/mo</span>
            </div>
            <p className="text-sm text-gray-500 font-medium">Unlock unlimited generations and priority AI strategist.</p>
          </div>

          <div className="grid gap-4">
            {[
              "Unlimited Startup Strategy Generations",
              "Priority AI Processing (Faster Results)",
              "Advanced MVP & Growth Modules",
              "Export to PDF & Markdown",
              "24/7 Priority Founder Support"
            ].map((feature, i) => (
              <div key={i} className="flex items-center gap-4 p-5 bg-emerald-50/50 dark:bg-emerald-900/10 rounded-2xl border border-emerald-100/50 dark:border-emerald-800/50">
                <div className="w-6 h-6 rounded-full bg-emerald-600 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-4 h-4 text-white" />
                </div>
                <span className="text-sm font-bold text-gray-700 dark:text-gray-300">{feature}</span>
              </div>
            ))}
          </div>

          <button 
            onClick={() => setActiveModal('payment')}
            className="w-full bg-emerald-600 text-white py-5 rounded-2xl font-black uppercase tracking-widest text-sm hover:bg-emerald-700 shadow-2xl shadow-emerald-600/30 transition-all flex items-center justify-center gap-3 group"
          >
            <CreditCard className="w-5 h-5" />
            Upgrade to Empire Pro
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      </Modal>

      <Modal isOpen={activeModal === 'payment'} onClose={() => setActiveModal('pricing')} title="Complete Payment">
        <div className="space-y-8">
          <div className="text-center space-y-4">
            <div className="flex items-center justify-center gap-3">
              <div className="flex items-center gap-2 px-3 py-1 bg-blue-50 dark:bg-blue-900/20 rounded-full border border-blue-100 dark:border-blue-800">
                <CreditCard className="w-3.5 h-3.5 text-blue-600" />
                <span className="text-[9px] font-black uppercase tracking-widest text-blue-600">Secure Payment</span>
              </div>
              <div className="flex items-center gap-2 px-3 py-1 bg-emerald-50 dark:bg-emerald-900/20 rounded-full border border-emerald-100 dark:border-emerald-800">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-[9px] font-black uppercase tracking-widest text-emerald-600">Verified</span>
              </div>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-gray-400 font-medium">Total Amount Due</p>
              <h4 className="text-4xl font-black tracking-tighter text-gray-900 dark:text-white">
                ${appliedCoupon ? (config.monthlyCost * (1 - appliedCoupon.discount / 100)).toFixed(2) : config.monthlyCost}
              </h4>
            </div>
          </div>

          <div className="p-6 bg-gray-50 dark:bg-gray-800/50 rounded-[2rem] border border-gray-100 dark:border-gray-800 space-y-6">
            <div className="space-y-4">
              <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-1">Apply Discount</label>
              <div className="flex gap-2">
                <input 
                  type="text" 
                  placeholder="COUPON CODE" 
                  className="flex-1 px-5 py-4 rounded-2xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm font-bold uppercase tracking-widest outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                />
                <button 
                  onClick={applyCoupon}
                  className="px-6 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-black dark:hover:bg-gray-100 transition-all"
                >
                  Apply
                </button>
              </div>
              {appliedCoupon && (
                <div className="flex items-center justify-between px-4 py-2 bg-emerald-100/50 dark:bg-emerald-900/20 rounded-xl border border-emerald-100 dark:border-emerald-800">
                  <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">Code {appliedCoupon.code} Applied</span>
                  <span className="text-[10px] font-black text-emerald-600">-{appliedCoupon.discount}%</span>
                </div>
              )}
            </div>

            <div className="space-y-4">
              <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-1">Scan to Pay</label>
              <div className="bg-white p-4 rounded-3xl border border-gray-100 shadow-sm flex items-center justify-center">
                <img src={config.paymentQRCodeUrl} alt="Payment QR" className="w-48 h-48 object-contain" />
              </div>
              <p className="text-[10px] text-center text-gray-400 font-medium px-4 leading-relaxed">
                Scan using any banking app (Raast, EasyPaisa, JazzCash) or Visa/Mastercard enabled app.
              </p>
            </div>

            <div className="space-y-4">
              <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-1">Upload Proof</label>
              <div className="relative group">
                <input 
                  type="file" 
                  accept="image/*" 
                  className="hidden" 
                  id="proof-upload"
                  onChange={handleFileUpload}
                />
                <label 
                  htmlFor="proof-upload"
                  className="flex flex-col items-center justify-center gap-3 p-8 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-3xl cursor-pointer hover:border-emerald-500 hover:bg-emerald-50/30 dark:hover:bg-emerald-900/10 transition-all group"
                >
                  {proofFile ? (
                    <div className="flex items-center gap-3 text-emerald-600">
                      <CheckCircle2 className="w-6 h-6" />
                      <span className="text-xs font-black uppercase tracking-widest">Proof Selected</span>
                    </div>
                  ) : (
                    <>
                      <div className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-gray-400 group-hover:text-emerald-600 group-hover:bg-emerald-100/50 transition-all">
                        <Upload className="w-6 h-6" />
                      </div>
                      <span className="text-[10px] font-black uppercase tracking-widest text-gray-400 group-hover:text-emerald-600">Upload Screenshot</span>
                    </>
                  )}
                </label>
              </div>
            </div>
          </div>

          <button 
            onClick={handlePaymentSubmit}
            disabled={!proofFile || isUploading}
            className="w-full bg-emerald-600 text-white py-5 rounded-2xl font-black uppercase tracking-widest text-sm hover:bg-emerald-700 shadow-2xl shadow-emerald-600/30 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
          >
            {isUploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <ShieldCheck className="w-5 h-5" />}
            {isUploading ? 'Verifying...' : 'Submit for Verification'}
          </button>
        </div>
      </Modal>
    </div>
  );
}
