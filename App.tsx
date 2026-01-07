import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './src/components/Sidebar';
import Header from './src/components/Header';
import SetBrowser from './src/pages/SetBrowser';
import CardDetail from './src/pages/CardDetail';

const App: React.FC = () => {
  return (
    <HashRouter>
      <div className="flex h-screen w-screen overflow-hidden bg-op-dark text-gray-100 font-sans">
        <Sidebar />
        <div className="flex-1 flex flex-col h-full min-w-0">
          <Header />
          <main className="flex-1 overflow-hidden relative">
            <Routes>
              <Route path="/sets" element={<SetBrowser />} />
              <Route path="/cards/:id" element={<CardDetail />} />
              <Route path="/" element={<Navigate to="/sets" replace />} />
            </Routes>
          </main>
        </div>
      </div>
    </HashRouter>
  );
};

export default App;