import React from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "./components/ui/sonner";
import Header from "./components/Header";
import Hero from "./components/Hero";
import About from "./components/About";
import Products from "./components/Products";
import Projects from "./components/Projects";
import Reviews from "./components/Reviews";
import Contact from "./components/Contact";
import Footer from "./components/Footer";
import WhatsAppButton from "./components/WhatsAppButton";
import ClerkAuthProvider from "./components/auth/ClerkAuthProvider";
import AuthPage from "./pages/AuthPage";
import AdminDashboard from "./pages/AdminDashboard";
const Home = () => (
  <>
    <Header />
    <Hero />
    <About />
    <Products />
    <Projects />
    <Reviews />
    <Contact />
    <Footer />
    <WhatsAppButton />
  </>
);
const withAuth = (el) => <ClerkAuthProvider>{el}</ClerkAuthProvider>;
function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/sign-in/*" element={withAuth(<AuthPage mode="sign-in" />)} />
          <Route path="/sign-up/*" element={withAuth(<AuthPage mode="sign-up" />)} />
          <Route path="/admin" element={withAuth(<AdminDashboard />)} />
        </Routes>
      </BrowserRouter>
      <Toaster position="top-right" />
    </div>
  );
}
export default App;