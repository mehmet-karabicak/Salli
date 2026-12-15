const { performance } = require('node:perf_hooks');
require('../src/shared/settings.js');
require('../src/languages/patterns.js');
require('../src/content/detector.js');

const fragment = 'Our Prophet SAWS. والنبي ﷺ. Hz. Muhammed SAVS! حضرت محمد (ص). ';
for (const limit of [1000, 10000, 30000, 30001]) {
  const text = fragment.repeat(Math.ceil(limit / fragment.length)).slice(0, limit);
  const measure = (label, run) => {
    for (let i = 0; i < 10; i++) run();
    const timings = Array.from({ length: 50 }, () => {
      const start = performance.now();
      run();
      return performance.now() - start;
    }).sort((a, b) => a - b);
    console.log(label, limit, 'UTF-16 units', 'median', timings[25].toFixed(3), 'ms',
      'p95', timings[47].toFixed(3), 'ms');
  };
  measure('detect', () => Salli.detect(text));
  measure('expand-plan', () => Salli.findExpansions(text, Salli.defaults, { start: 0, end: limit }));
}
