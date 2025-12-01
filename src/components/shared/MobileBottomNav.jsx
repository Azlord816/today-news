import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion, AnimatePresence } from "framer-motion";
import { 
  LayoutDashboard, Library, ShoppingCart, GraduationCap, 
  Briefcase
} from "lucide-react";

const navItems = [
  { title: "My Sphere", url: createPageUrl("Dashboard"), icon: LayoutDashboard, page: "Dashboard" },
  { title: "News Hub", url: createPageUrl("MyLibrary"), icon: Library, page: "MyLibrary" },
  { title: "Shop", url: createPageUrl("EcommerceHub"), icon: ShoppingCart, page: "EcommerceHub" },
  { title: "Courses", url: createPageUrl("CoursesHub"), icon: GraduationCap, page: "CoursesHub" },
  { title: "Jobs", url: createPageUrl("JobsHub"), icon: Briefcase, page: "JobsHub" }
];

export default function MobileBottomNav({ currentPage = "Dashboard" }) {
  const location = useLocation();
  const [isVisible, setIsVisible] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      
      if (currentScrollY < lastScrollY || currentScrollY < 50) {
        setIsVisible(true);
      } else if (currentScrollY > lastScrollY && currentScrollY > 100) {
        setIsVisible(false);
      }
      
      setLastScrollY(currentScrollY);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [lastScrollY]);

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-slate-200 shadow-2xl safe-area-bottom"
        >
          <div className="grid grid-cols-5 h-16 max-w-screen-lg mx-auto">
            {navItems.map((item, idx) => {
              const isActive = location.pathname === item.url || currentPage === item.page;
              return (
                <Link
                  key={idx}
                  to={item.url}
                  className={`flex flex-col items-center justify-center gap-0.5 transition-all ${
                    isActive 
                      ? 'text-indigo-600' 
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <item.icon className={`w-6 h-6 ${isActive ? 'text-indigo-600' : 'text-slate-600'}`} />
                  <span className={`text-[10px] font-medium ${isActive ? 'text-indigo-600' : 'text-slate-600'}`}>
                    {item.title}
                  </span>
                </Link>
              );
            })}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}