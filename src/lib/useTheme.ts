'use client';
import { useState, useEffect } from 'react';

export function useTheme() {
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('bashakhuji_theme');
    if (saved === 'dark') setDarkMode(true);
    else setDarkMode(false);
  }, []);

  const toggleTheme = () => {
    setDarkMode((prev) => {
      const next = !prev;
      localStorage.setItem('bashakhuji_theme', next ? 'dark' : 'light');
      return next;
    });
  };

  return { darkMode, toggleTheme };
}
