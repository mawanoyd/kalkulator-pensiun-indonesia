/**
 * ML Engine for Retirement Readiness
 * Uses TensorFlow.js for client-side neural network inference
 * All processing happens in the browser — no data leaves the device
 */
(function() {
  'use strict';

  const MODEL_URL = '/ml/model.json';
  let model = null;
  let isLoaded = false;
  let isTraining = false;

  // Feature normalization parameters
  const FEATURE_RANGES = {
    age: { min: 25, max: 60 },
    savings: { min: 0, max: 5000000000 },
    salary: { min: 0, max: 500000000 },
    savingsRate: { min: 0, max: 50 },
    riskTolerance: { min: 1, max: 5 },
    inflationRate: { min: 2, max: 6 },
    retirementAge: { min: 50, max: 65 }
  };

  /**
   * Normalize input features to 0-1 range
   */
  function normalizeFeatures(features) {
    return [
      (features.age - FEATURE_RANGES.age.min) / (FEATURE_RANGES.age.max - FEATURE_RANGES.age.min),
      Math.min(1, features.savings / FEATURE_RANGES.savings.max),
      Math.min(1, features.salary / FEATURE_RANGES.salary.max),
      features.savingsRate / FEATURE_RANGES.savingsRate.max,
      (features.riskTolerance - FEATURE_RANGES.riskTolerance.min) / (FEATURE_RANGES.riskTolerance.max - FEATURE_RANGES.riskTolerance.min),
      (features.inflationRate - FEATURE_RANGES.inflationRate.min) / (FEATURE_RANGES.inflationRate.max - FEATURE_RANGES.inflationRate.min),
      (features.retirementAge - FEATURE_RANGES.retirementAge.min) / (FEATURE_RANGES.retirementAge.max - FEATURE_RANGES.retirementAge.min)
    ];
  }

  /**
   * Load pre-trained model from file
   */
  async function loadModel() {
    if (isLoaded || !window.tf) return;

    try {
      model = await window.tf.loadLayersModel(MODEL_URL);
      isLoaded = true;
      console.log('[ML] Model loaded successfully');
    } catch (e) {
      console.warn('[ML] Failed to load model, using rule-based fallback:', e.message);
      isLoaded = false;
    }
  }

  /**
   * Train model from synthetic data
   * Called on first visit if no cached model exists
   */
  async function trainModel(numSamples = 3000, onProgress = null) {
    if (!window.tf || isTraining) return;
    isTraining = true;

    try {
      // Generate training data
      const trainingData = generateTrainingData(numSamples);

      // Extract features and labels
      const xs = trainingData.map(d => d.features);
      const ys = trainingData.map(d => d.labels);

      // Convert to tensors
      const xsTensor = window.tf.tensor2d(xs);
      const ysTensor = window.tf.tensor2d(ys);

      // Build model: 7 inputs -> 32 -> 16 -> 3 outputs
      const newModel = window.tf.sequential();
      newModel.add(window.tf.layers.dense({
        inputShape: [7],
        units: 32,
        activation: 'relu',
        kernelInitializer: 'heNormal'
      }));
      newModel.add(window.tf.layers.dropout({ rate: 0.2 }));
      newModel.add(window.tf.layers.dense({
        units: 16,
        activation: 'relu',
        kernelInitializer: 'heNormal'
      }));
      newModel.add(window.tf.layers.dense({
        units: 3,
        activation: 'sigmoid'
      }));

      newModel.compile({
        optimizer: window.tf.train.adam(0.001),
        loss: 'meanSquaredError'
      });

      // Train
      await newModel.fit(xsTensor, ysTensor, {
        epochs: 50,
        batchSize: 64,
        validationSplit: 0.15,
        callbacks: {
          onEpochEnd: (epoch, logs) => {
            if (onProgress) {
              onProgress({
                epoch: epoch + 1,
                totalEpochs: 50,
                loss: logs.loss.toFixed(4),
                valLoss: logs.val_loss.toFixed(4)
              });
            }
          }
        }
      });

      model = newModel;
      isLoaded = true;

      // Save to browser storage for future visits
      try {
        await model.save('localstorage://pensiun-ml-model');
        console.log('[ML] Model saved to localStorage');
      } catch (e) {
        console.warn('[ML] Could not save model:', e.message);
      }

      // Cleanup tensors
      xsTensor.dispose();
      ysTensor.dispose();

    } catch (e) {
      console.error('[ML] Training failed:', e.message);
    } finally {
      isTraining = false;
    }
  }

  /**
   * Try to load cached model from localStorage
   */
  async function loadCachedModel() {
    if (!window.tf) return false;

    try {
      model = await window.tf.loadLayersModel('localstorage://pensiun-ml-model');
      isLoaded = true;
      console.log('[ML] Cached model loaded from localStorage');
      return true;
    } catch (e) {
      return false;
    }
  }

  /**
   * Predict retirement readiness using ML or fallback
   */
  async function predict(features) {
    const normalized = normalizeFeatures(features);

    // Try ML prediction first
    if (isLoaded && model) {
      try {
        const input = window.tf.tensor2d([normalized]);
        const prediction = model.predict(input);
        const result = await prediction.data();
        input.dispose();
        prediction.dispose();

        const score = Math.round(result[0] * 100);
        const allocationIndex = Math.round(result[1] * 5);
        const confidence = result[2];

        return {
          score: Math.max(0, Math.min(100, score)),
          allocationIndex: Math.max(0, Math.min(5, allocationIndex)),
          confidence: Math.round(confidence * 100),
          method: 'ml',
          grade: getGrade(score)
        };
      } catch (e) {
        console.warn('[ML] Prediction failed, using fallback:', e.message);
      }
    }

    // Fallback to rule-based
    const fallback = calculateRetirementReadinessScore({
      currentAge: features.age,
      currentSavings: features.savings,
      annualSalary: features.salary,
      savingsRate: features.savingsRate,
      riskTolerance: features.riskTolerance,
      inflationRate: features.inflationRate,
      retirementAge: features.retirementAge
    });

    const alloc = recommendAllocation({
      currentAge: features.age,
      yearsToRetirement: features.retirementAge - features.age,
      riskTolerance: features.riskTolerance,
      currentSavings: features.savings,
      annualSalary: features.salary
    });

    return {
      score: fallback.score,
      allocationIndex: alloc.recommendedIndex,
      confidence: 75,
      method: 'rule-based',
      grade: fallback.grade
    };
  }

  function getGrade(score) {
    if (score >= 80) return 'Sangat Baik';
    if (score >= 60) return 'Baik';
    if (score >= 40) return 'Cukup';
    if (score >= 20) return 'Kurang';
    return 'Perlu Perhatian';
  }

  // Initialize: try cache, then load from file, then train
  async function init(onProgress = null) {
    if (!window.tf) {
      console.warn('[ML] TensorFlow.js not loaded');
      return;
    }

    // Try cached model first
    const cached = await loadCachedModel();
    if (cached) return;

    // Try loading from file
    await loadModel();

    // If still no model, train one
    if (!isLoaded) {
      await trainModel(3000, onProgress);
    }
  }

  // Public API
  window.MLEngine = {
    init,
    predict,
    loadModel,
    trainModel,
    isLoaded: () => isLoaded,
    isTraining: () => isTraining
  };
})();
