import React from 'react';

const Footer = () => (
  <footer className="pp-footer">
    <span>© {new Date().getFullYear()} Pose Prompter</span>
    <a href="#pricing">Prices</a>
    <a href="#terms">Terms</a>
    <a href="#privacy">Privacy</a>
  </footer>
);

export default Footer;
