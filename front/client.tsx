import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import axios from 'axios';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import App from '@layouts/App';

axios.defaults.baseURL = 'http://localhost:3095';
axios.defaults.withCredentials = true;

const rootElement = document.getElementById('app');
if (!rootElement) throw new Error('Root element #app not found');

const root = createRoot(rootElement);
root.render(
  <BrowserRouter>
    <App />
    <ToastContainer position="bottom-center" autoClose={3000} />
  </BrowserRouter>,
);
