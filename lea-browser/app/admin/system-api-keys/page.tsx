'use client';

import { useState, useEffect } from 'react';

interface ApiKeyData {
  provider: string;
  apiKey: string;
  isActive: boolean;
  dailyLimit?: number | null;
  monthlyLimit?: number | null;
  lastUsed?: string | null;
  usageCount: number;
}

const PROVIDERS = [
  { id: 'openai', name: 'OpenAI', description: 'GPT models and embeddings' },
  { id: 'anthropic', name: 'Anthropic', description: 'Claude models' },
  { id: 'brave', name: 'Brave Search', description: 'Web search API' },
  { id: 'serp', name: 'SERP API', description: 'Google search results' },
];

export default function SystemApiKeysPage() {
  const [keys, setKeys] = useState<ApiKeyData[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  
  const [formData, setFormData] = useState<Record<string, { apiKey: string; isActive: boolean }>>({
    openai: { apiKey: '', isActive: true },
    anthropic: { apiKey: '', isActive: true },
    brave: { apiKey: '', isActive: true },
    serp: { apiKey: '', isActive: true },
  });

  useEffect(() => {
    loadKeys();
  }, []);

  const loadKeys = async () => {
    try {
      const response = await fetch('/api/admin/system-api-keys');
      if (response.ok) {
        const data = await response.json();
        setKeys(data.keys || []);
        
        // Populate form with existing keys
        const newFormData = { ...formData };
        data.keys.forEach((key: ApiKeyData) => {
          newFormData[key.provider] = {
            apiKey: key.apiKey,
            isActive: key.isActive,
          };
        });
        setFormData(newFormData);
      }
    } catch (error) {
      console.error('Failed to load keys:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (provider: string) => {
    setSaving(true);
    setMessage(null);
    
    try {
      const response = await fetch('/api/admin/system-api-keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider,
          apiKey: formData[provider].apiKey,
          isActive: formData[provider].isActive,
        }),
      });
      
      const data = await response.json();
      
      if (response.ok) {
        setMessage({ type: 'success', text: `${provider} API key saved successfully!` });
        await loadKeys();
      } else {
        setMessage({ type: 'error', text: data.error || 'Failed to save API key' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to save API key' });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (provider: string, isActive: boolean) => {
    try {
      const response = await fetch('/api/admin/system-api-keys', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider, isActive }),
      });
      
      if (response.ok) {
        setFormData(prev => ({
          ...prev,
          [provider]: { ...prev[provider], isActive },
        }));
        await loadKeys();
      }
    } catch (error) {
      console.error('Failed to toggle status:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[hsl(var(--bg-primary))] flex items-center justify-center">
        <div className="text-[hsl(var(--text-secondary))]">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[hsl(var(--bg-primary))] p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-[hsl(var(--text-primary))] mb-2">
            System API Keys
          </h1>
          <p className="text-[hsl(var(--text-secondary))]">
            Manage encrypted API keys for external services
          </p>
        </div>

        {/* Message */}
        {message && (
          <div
            className={`mb-6 p-4 rounded-lg ${
              message.type === 'success'
                ? 'bg-green-500/10 border border-green-500/20 text-green-400'
                : 'bg-red-500/10 border border-red-500/20 text-red-400'
            }`}
          >
            {message.text}
          </div>
        )}

        {/* API Keys */}
        <div className="space-y-6">
          {PROVIDERS.map((provider) => {
            const keyData = keys.find((k) => k.provider === provider.id);
            const isConfigured = keyData !== undefined;

            return (
              <div
                key={provider.id}
                className="bg-[hsl(var(--bg-secondary))] border border-[hsl(var(--border-primary))] rounded-lg p-6"
              >
                {/* Provider Header */}
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-[hsl(var(--text-primary))] mb-1">
                      {provider.name}
                    </h3>
                    <p className="text-sm text-[hsl(var(--text-secondary))]">
                      {provider.description}
                    </p>
                  </div>
                  {isConfigured && (
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-medium ${
                        keyData.isActive
                          ? 'bg-green-500/10 text-green-400'
                          : 'bg-gray-500/10 text-gray-400'
                      }`}
                    >
                      {keyData.isActive ? 'Active' : 'Inactive'}
                    </span>
                  )}
                </div>

                {/* API Key Input */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-[hsl(var(--text-secondary))] mb-2">
                    API Key
                  </label>
                  <input
                    type="password"
                    value={formData[provider.id]?.apiKey || ''}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        [provider.id]: {
                          ...prev[provider.id],
                          apiKey: e.target.value,
                        },
                      }))
                    }
                    placeholder={`Enter ${provider.name} API key`}
                    className="w-full px-4 py-2 bg-[hsl(var(--bg-tertiary))] border border-[hsl(var(--border-primary))] rounded-lg text-[hsl(var(--text-primary))] placeholder-[hsl(var(--text-tertiary))] focus:outline-none focus:border-[hsl(var(--border-active))]"
                  />
                </div>

                {/* Usage Stats */}
                {isConfigured && (
                  <div className="mb-4 p-3 bg-[hsl(var(--bg-tertiary))] rounded-lg">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-[hsl(var(--text-tertiary))]">Usage Count:</span>
                        <span className="ml-2 text-[hsl(var(--text-primary))] font-medium">
                          {keyData.usageCount}
                        </span>
                      </div>
                      <div>
                        <span className="text-[hsl(var(--text-tertiary))]">Last Used:</span>
                        <span className="ml-2 text-[hsl(var(--text-primary))] font-medium">
                          {keyData.lastUsed
                            ? new Date(keyData.lastUsed).toLocaleDateString()
                            : 'Never'}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => handleSave(provider.id)}
                    disabled={saving || !formData[provider.id]?.apiKey}
                    className="px-4 py-2 bg-[hsl(var(--interactive-primary))] text-white rounded-lg hover:bg-[hsl(var(--interactive-hover))] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {saving ? 'Saving...' : 'Save Key'}
                  </button>

                  {isConfigured && (
                    <button
                      onClick={() => handleToggleStatus(provider.id, !keyData.isActive)}
                      className="px-4 py-2 border border-[hsl(var(--border-primary))] text-[hsl(var(--text-primary))] rounded-lg hover:bg-[hsl(var(--bg-tertiary))] transition-colors"
                    >
                      {keyData.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Info Box */}
        <div className="mt-8 p-6 bg-blue-500/10 border border-blue-500/20 rounded-lg">
          <h4 className="text-sm font-semibold text-blue-400 mb-2">🔒 Security Notice</h4>
          <p className="text-sm text-[hsl(var(--text-secondary))]">
            API keys are encrypted using AES-256-GCM encryption before being stored in the database.
            The encryption key should be set in your <code className="px-1 py-0.5 bg-[hsl(var(--bg-tertiary))] rounded">ENCRYPTION_KEY</code> environment variable.
          </p>
        </div>
      </div>
    </div>
  );
}

