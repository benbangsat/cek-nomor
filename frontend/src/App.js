import React, { useState, useRef } from 'react';
import axios from 'axios';
import './App.css';

// Create axios instance with default config
const api = axios.create({
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

const MAX_NUMBERS = 5000;

function App() {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [phoneNumbers, setPhoneNumbers] = useState('');
  const [countryCode, setCountryCode] = useState('ID');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('single');
  const fileInputRef = useRef(null);

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      setPhoneNumbers(event.target.result);
    };
    reader.readAsText(file);
  };

  const validateNumbers = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setResults(null);

    try {
      let numbersToValidate = [];
      
      if (activeTab === 'single') {
        if (!phoneNumber.trim()) {
          throw new Error('Please enter a phone number');
        }
        numbersToValidate = [phoneNumber.trim()];
      } else {
        if (!phoneNumbers.trim()) {
          throw new Error('Please enter or upload phone numbers');
        }
        
        // Split by new lines and commas, then clean up
        numbersToValidate = phoneNumbers
          .split(/[\n,]+/)
          .map(num => num.trim())
          .filter(num => num.length > 0);
        
        if (numbersToValidate.length === 0) {
          throw new Error('No valid phone numbers found');
        }

        if (numbersToValidate.length > MAX_NUMBERS) {
          throw new Error(`Maximum ${MAX_NUMBERS} numbers can be validated at once`);
        }
      }

      const endpoint = activeTab === 'single' ? '/api/validate' : '/api/validate/bulk';
      const requestData = activeTab === 'single'
        ? { phoneNumber: phoneNumber, countryCode: countryCode || 'ID' }
        : { 
            phoneNumbers: phoneNumbers.split(/[\n,]+/).map(n => n.trim()).filter(n => n),
            countryCode: countryCode || 'ID'
          };

      console.log('Sending request to:', endpoint);
      console.log('Request data:', requestData);
      
      const response = await api.post(endpoint, requestData);
      console.log('Response received:', response.status, response.statusText);
      setResults(response.data);
      
    } catch (err) {
      console.error('Error:', err);
      // Handle network errors specifically
      if (err.code === 'ECONNREFUSED') {
        setError('Tidak dapat terhubung ke server. Pastikan backend berjalan di port 3001.');
      } else {
        setError(err.response?.data?.error || err.message || 'Terjadi kesalahan saat memvalidasi nomor');
      }
    } finally {
      setLoading(false);
    }
  };

  const renderSingleNumberForm = () => (
    <div className="form-group">
      <label htmlFor="phoneNumber">Phone Number:</label>
      <input
        type="text"
        id="phoneNumber"
        value={phoneNumber}
        onChange={(e) => setPhoneNumber(e.target.value)}
        placeholder="e.g., 81234567890"
        className="form-control"
        disabled={loading}
      />
    </div>
  );

  const renderBulkForm = () => (
    <div className="form-group">
      <div className="file-upload-container">
        <button 
          type="button" 
          className="upload-button"
          onClick={() => fileInputRef.current?.click()}
          disabled={loading}
        >
          📄 Upload TXT/CSV File
        </button>
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileUpload}
          accept=".txt,.csv"
          style={{ display: 'none' }}
          disabled={loading}
        />
        <span className="file-upload-hint">or paste numbers below (one per line or comma-separated)</span>
      </div>
      <textarea
        value={phoneNumbers}
        onChange={(e) => setPhoneNumbers(e.target.value)}
        placeholder={"81234567890\n81234567891\n81234567892"}
        className="form-control numbers-textarea"
        rows={10}
        disabled={loading}
      />
      <div className="numbers-count">
        {phoneNumbers ? 
          `${phoneNumbers.split(/[\n,]+/).filter(n => n.trim()).length} numbers detected` : 
          'No numbers detected'}
      </div>
    </div>
  );

  const getResultsText = () => {
    if (!results) return '';
    
    let textToCopy = '';
    const items = results.results ? results.results : [results];
    
    items.forEach(item => {
      textToCopy += `${item.originalNumber} `;
      if (item.valid) {
        textToCopy += '✅';
      } else {
        textToCopy += '❌';
      }
      textToCopy += '\n';
    });
    
    return textToCopy;
  };

  const downloadResults = () => {
    const textToCopy = getResultsText();
    if (!textToCopy) return;
    
    // Create download link
    const blob = new Blob([textToCopy], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hasil-validasi-${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const copyToClipboard = () => {
    const textArea = document.createElement('textarea');
    textArea.value = getResultsText();
    document.body.appendChild(textArea);
    textArea.select();
    document.execCommand('copy');
    document.body.removeChild(textArea);
    
    // Show copied message
    const button = document.querySelector('.copy-button');
    if (button) {
      const originalText = button.textContent;
      button.textContent = '✅ Tersalin!';
      setTimeout(() => {
        button.textContent = originalText;
      }, 2000);
    }
  };

  const renderResults = () => {
    if (!results) return null;

    const resultsText = getResultsText();
    const itemCount = results.results ? results.results.length : 1;
    
    return (
      <div className="results">
        <div className="results-header">
          <h3>Hasil Validasi</h3>
          <div className="result-actions">
            <button 
              onClick={copyToClipboard}
              className="copy-button"
              title="Salin ke clipboard"
            >
              📋 Salin
            </button>
            <button 
              onClick={downloadResults}
              className="download-button"
              title="Download hasil validasi"
            >
              📥 Download
            </button>
          </div>
        </div>
        <p>
          ✅ Valid: <strong>{results.valid || (results.valid === 0 ? 0 : (results.valid ? 1 : 0))}</strong> | 
          ❌ Tidak Valid: <strong>{results.invalid || (results.invalid === 0 ? 0 : (results.valid ? 0 : 1))}</strong>
        </p>
        <div className="results-textarea-container">
          <textarea
            className="results-textarea"
            value={resultsText}
            readOnly
            onClick={(e) => e.target.select()}
          />
        </div>
        {itemCount > 100 && (
          <div className="result-more">
            Menampilkan 100 dari {itemCount} nomor. Gunakan tombol Download untuk melihat semua hasil.
          </div>
        )}
      </div>
    );
  };


  return (
    <div className="app">
      <header className="app-header">
        <h1>Cek Nomor Generator</h1>
        <p>Cek Nomor Valid ✅ atau Tidak Valid ❌</p>
      </header>

      <main className="app-main">
        <div className="tabs">
          <button 
            className={`tab ${activeTab === 'single' ? 'active' : ''}`}
            onClick={() => setActiveTab('single')}
            disabled={loading}
          >
            SATU NOMOR
          </button>
          <button 
            className={`tab ${activeTab === 'bulk' ? 'active' : ''}`}
            onClick={() => setActiveTab('bulk')}
            disabled={loading}
          >
            BANYAK NOMOR
          </button>
        </div>

        <form onSubmit={validateNumbers} className="validator-form">
          <div className="form-group">
            <label htmlFor="countryCode">Country Code:</label>
            <select 
              id="countryCode"
              value={countryCode}
              onChange={(e) => setCountryCode(e.target.value)}
              className="form-control"
              disabled={loading}
            >
              <option value="ID">Indonesia (+62)</option>
              <option value="US">United States (+1)</option>
              <option value="GB">United Kingdom (+44)</option>
              <option value="SG">Singapore (+65)</option>
              <option value="MY">Malaysia (+60)</option>
              <option value="">Other</option>
            </select>
          </div>
          
          {activeTab === 'single' ? renderSingleNumberForm() : renderBulkForm()}

          <button 
            type="submit" 
            className="validate-button"
            disabled={loading}
          >
            {loading ? 'Validating...' : activeTab === 'single' ? 'Validate Number' : 'Validate Numbers'}
          </button>
        </form>

        {error && (
          <div className="result error">
            <h3>Error</h3>
            <p>{error}</p>
          </div>
        )}

        {renderResults()}
      </main>

      <footer className="app-footer">
        <p>обучение не является вариантом, но обучение является обязанностью и требуется</p>
      </footer>
    </div>
  );
}

export default App;
