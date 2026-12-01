import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Theme } from '@radix-ui/themes';
import App from './App.tsx';
import '@radix-ui/themes/styles.css';
import './index.css';

document.documentElement.dataset.theme = 'light';
document.documentElement.classList.remove('dark', 'dark-theme');
document.documentElement.style.colorScheme = 'light';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Theme appearance="light" accentColor="grass" grayColor="gray" radius="large">
      <App />
    </Theme>
  </StrictMode>
);
