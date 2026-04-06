/**
 * Run Creation Form Component
 * Collects all 8 required run parameters
 */

'use client';

import { useState } from 'react';

export interface RunFormData {
  train_dataset_id: string;
  test_dataset_id: string;
  target_column: string;
  task_type: 'classification' | 'regression';
  metric: string;
  cv_strategy: string;
  model_families: string[];
}

interface RunFormProps {
  onSubmit: (data: RunFormData) => Promise<void>;
  isLoading?: boolean;
  error?: string;
}

export default function RunForm({ onSubmit, isLoading = false, error }: RunFormProps) {
  const [formData, setFormData] = useState<RunFormData>({
    train_dataset_id: '',
    test_dataset_id: '',
    target_column: '',
    task_type: 'classification',
    metric: 'auc',
    cv_strategy: 'stratified_kfold',
    model_families: [],
  });

  const [selectedModels, setSelectedModels] = useState<Set<string>>(new Set());

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleModelToggle = (model: string) => {
    setSelectedModels((prev) => {
      const next = new Set(prev);
      if (next.has(model)) {
        next.delete(model);
      } else {
        next.add(model);
      }
      setFormData((prev) => ({
        ...prev,
        model_families: Array.from(next),
      }));
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedModels.size === 0) {
      alert('Select at least one model family');
      return;
    }
    await onSubmit(formData);
  };

  const availableModels = [
    'logistic_regression',
    'random_forest',
    'gradient_boosting',
    'xgboost',
    'lightgbm',
    'neural_network',
  ];

  return (
    <form onSubmit={handleSubmit} className="space-y-6 bg-white p-8 rounded-lg shadow">
      <h2 className="text-2xl font-bold text-aramis-primary">Create New Run</h2>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      {/* Dataset Selection */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700">Train Dataset ID</label>
          <input
            type="text"
            name="train_dataset_id"
            value={formData.train_dataset_id}
            onChange={handleInputChange}
            placeholder="550e8400-e29b-41d4-a716-446655440000"
            required
            className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-aramis-primary focus:border-transparent"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Test Dataset ID</label>
          <input
            type="text"
            name="test_dataset_id"
            value={formData.test_dataset_id}
            onChange={handleInputChange}
            placeholder="550e8400-e29b-41d4-a716-446655440001"
            required
            className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-aramis-primary focus:border-transparent"
          />
        </div>
      </div>

      {/* Target and Task Type */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700">Target Column</label>
          <input
            type="text"
            name="target_column"
            value={formData.target_column}
            onChange={handleInputChange}
            placeholder="churn"
            required
            className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-aramis-primary focus:border-transparent"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Task Type</label>
          <select
            name="task_type"
            value={formData.task_type}
            onChange={handleInputChange}
            className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-aramis-primary focus:border-transparent"
          >
            <option value="classification">Classification</option>
            <option value="regression">Regression</option>
          </select>
        </div>
      </div>

      {/* Metric and CV Strategy */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700">Metric</label>
          <select
            name="metric"
            value={formData.metric}
            onChange={handleInputChange}
            className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-aramis-primary focus:border-transparent"
          >
            <option value="auc">AUC</option>
            <option value="accuracy">Accuracy</option>
            <option value="f1">F1 Score</option>
            <option value="rmse">RMSE</option>
            <option value="mae">MAE</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">CV Strategy</label>
          <select
            name="cv_strategy"
            value={formData.cv_strategy}
            onChange={handleInputChange}
            className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-aramis-primary focus:border-transparent"
          >
            <option value="stratified_kfold">Stratified K-Fold</option>
            <option value="kfold">K-Fold</option>
            <option value="time_series">Time Series</option>
          </select>
        </div>
      </div>

      {/* Model Family Selection */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Model Families</label>
        <div className="grid grid-cols-3 gap-2">
          {availableModels.map((model) => (
            <label key={model} className="flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={selectedModels.has(model)}
                onChange={() => handleModelToggle(model)}
                className="w-4 h-4 rounded border-gray-300 text-aramis-primary focus:ring-aramis-primary"
              />
              <span className="ml-2 text-sm text-gray-700">{model.replace('_', ' ')}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={isLoading}
        className="w-full bg-aramis-primary hover:bg-blue-700 text-white font-semibold py-3 px-4 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isLoading ? 'Creating Run...' : 'Create Run'}
      </button>
    </form>
  );
}
