import React, { useState, useEffect } from 'react';
import { FaEnvelope, FaPhoneAlt, FaFacebook, FaLinkedin, FaInstagram } from 'react-icons/fa';

const TopBar = () => {
  const [issn, setIssn] = useState('2839-9226');

  useEffect(() => {
    fetch(`${import.meta.env.VITE_API_URL}/settings/public`)
      .then(res => res.json())
      .then(data => {
        if (data.issn) setIssn(data.issn);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="bg-primary text-white text-xs py-1.5 hidden md:block">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex justify-between items-center">
        <div className="flex items-center gap-4">
          <span className="font-semibold text-white text-xs">Multidisciplinary Journal</span>
          <a href="mailto:editor@praxis.org.in" className="flex items-center gap-1 group hover:text-blue-200 transition-colors">
            <FaEnvelope className="text-blue-300 text-xs" />
            <span>editor@praxis.org.in</span>
          </a>
          <a href="tel:+918081716983" className="flex items-center gap-1 group hover:text-blue-200 transition-colors">
            <FaPhoneAlt className="text-blue-300 text-xs" />
            <span>+91 80817 16983</span>
          </a>
          <span className="text-blue-100 font-semibold tracking-wide bg-white/10 px-2 py-0.5 rounded border border-white/20 text-xs">
            e-ISSN{issn ? `: ${issn}` : ''}
          </span>
          <span className="text-blue-100/90">Established in 2026</span>
          <span className="text-blue-100/90">• An online refereed Journal (peer reviewed Journal)</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-gray-300">Follow Us:</span>
          <a href="https://www.facebook.com/profile.php?id=61593789151403" target="_blank" rel="noreferrer" className="hover:text-blue-300 transition-colors"><FaFacebook /></a>
          <a href="https://www.linkedin.com/in/praxis-jsbis-1133a4431/" target="_blank" rel="noreferrer" className="hover:text-blue-300 transition-colors"><FaLinkedin /></a>
          <a href="https://www.instagram.com/praxisjsbis/" target="_blank" rel="noreferrer" className="hover:text-blue-300 transition-colors"><FaInstagram /></a>
        </div>
      </div>
    </div>
  );
};

export default TopBar;
