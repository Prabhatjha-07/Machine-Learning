import React, { useState } from 'react';
import { Eye, ArrowRight } from 'lucide-react';
import { VisualizerType, RoadmapHierarchy } from '../types/roadmap';
import { ConceptVisualizer } from '../components/visualizers/ConceptVisualizer';

interface Props {
  roadmap: RoadmapHierarchy;
  onSelectSubtopic: (id: string) => void;
}

const CATALOG: { type: VisualizerType; title: string; phaseHint: string; description: string }[] = [
  { type: 'loops_functions', title: '1. Loops & Functions Call Stack', phaseHint: 'Phase 1: Control Flow & Functions', description: 'Step through Python loop iterations, accumulator mutations, and function stack frames.' },
  { type: 'arrays_matrices', title: '2. Arrays, Matrices & Broadcasting', phaseHint: 'Phase 1, 2 & 3: Lists, Linear Algebra & NumPy', description: 'Inspect dot-product cell summation, axis transposition, and broadcasting.' },
  { type: 'gradient_descent', title: '3. Gradient Descent Optimization', phaseHint: 'Phase 2, 5 & 6: Calculus & Linear Models', description: 'Adjust learning rate η and watch weights descend non-convex loss landscapes.' },
  { type: 'neural_networks', title: '4. Neural Networks & Activations', phaseHint: 'Phase 8 & 9: Deep Learning & Transformers', description: 'Modify inputs and activation functions (ReLU, Sigmoid, Tanh) to see hidden layers.' },
  { type: 'backpropagation', title: '5. Backpropagation & Chain Rule', phaseHint: 'Phase 8: Computational Graphs & Autograd', description: 'Toggle forward activation flow vs backward error gradient propagation.' },
  { type: 'decision_trees', title: '6. Decision Trees & Gini Impurity', phaseHint: 'Phase 6: CART, Random Forests & Boosting', description: 'Slide split thresholds to observe child node Gini impurity and Information Gain.' },
  { type: 'clustering', title: '7. K-Means Clustering Convergence', phaseHint: 'Phase 6: Unsupervised Learning', description: 'Step through centroid reassignment and convergence in 2D feature space.' },
  { type: 'nn_training', title: '8. Neural Network Training Loop', phaseHint: 'Phase 8: Optimizers, Loss & Epochs', description: 'Simulate multi-epoch weight updates reducing Binary Cross-Entropy loss.' },
];

export const VisualizerLabPage: React.FC<Props> = ({ roadmap, onSelectSubtopic }) => {
  const [selectedType, setSelectedType] = useState<VisualizerType>('gradient_descent');

  const matchingSubtopics: { id: string; title: string; phaseNumber: number; topicTitle: string }[] = [];
  for (const p of roadmap.phases) {
    for (const s of p.stages) {
      for (const t of s.topics) {
        for (const sub of t.subtopics) {
          if (sub.visualizer_type === selectedType) {
            matchingSubtopics.push({ id: sub.id, title: sub.title, phaseNumber: p.number, topicTitle: t.title });
          }
        }
      }
    }
  }

  return (
    <div className="space-y-6 pb-12">
      <div className="p-5 rounded-2xl bg-white dark:bg-[#131722] border border-slate-200 dark:border-slate-800">
        <h1 className="text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2"><Eye className="w-5 h-5 text-indigo-400" /> Interactive ML & Data Science Concept Visualizer</h1>
        <p className="text-xs text-slate-400 mt-1">Select any visual simulation below and jump directly into its linked curriculum subtopics.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {CATALOG.map((item) => (
          <button key={item.type} onClick={() => setSelectedType(item.type)} className={`p-4 rounded-2xl border text-left transition ${selectedType === item.type ? 'bg-indigo-600/20 border-indigo-500 text-white' : 'bg-white dark:bg-[#131722] border-slate-200 dark:border-slate-800 text-slate-300'}`}>
            <div className="text-[11px] font-mono text-indigo-400">{item.phaseHint}</div>
            <div className="font-bold text-sm mt-1">{item.title}</div>
            <p className="text-xs text-slate-400 mt-1.5 line-clamp-2">{item.description}</p>
          </button>
        ))}
      </div>

      <ConceptVisualizer type={selectedType} />

      <div className="p-5 rounded-2xl bg-white dark:bg-[#131722] border border-slate-200 dark:border-slate-800 space-y-3">
        <h2 className="text-sm font-bold text-white">Roadmap Subtopics Using This Visualizer ({matchingSubtopics.length})</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
          {matchingSubtopics.map((sub) => (
            <button key={sub.id} onClick={() => onSelectSubtopic(sub.id)} className="px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 flex items-center justify-between text-left text-xs transition group">
              <div className="min-w-0 pr-2">
                <div className="text-[10px] font-mono text-indigo-400">Phase {sub.phaseNumber} • {sub.topicTitle}</div>
                <div className="font-semibold text-slate-200 truncate group-hover:text-white">{sub.title}</div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-indigo-400 shrink-0" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};