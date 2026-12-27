import { getAllListeningPorts, getProcessDetails, isSystemPid } from './inspector.js';
import { freePorts } from './killer.js';

export const DEV_PORT_CATALOG = [
  { port: 3000, label: 'Next.js / CRA / Rails', category: 'web' },
  { port: 3001, label: 'Secondary React / Node', category: 'web' },
  { port: 3002, label: 'Tertiary Web Dev', category: 'web' },
  { port: 4000, label: 'GraphQL / Hexo', category: 'web' },
  { port: 4200, label: 'Angular CLI', category: 'web' },
  { port: 5000, label: 'Flask / Express / ASP.NET', category: 'web' },
  { port: 5173, label: 'Vite (React/Vue/Svelte)', category: 'web' },
  { port: 5174, label: 'Vite Secondary', category: 'web' },
  { port: 8000, label: 'Django / FastAPI / PHP', category: 'web' },
  { port: 8080, label: 'Spring Boot / Tomcat', category: 'web' },
  { port: 8888, label: 'Jupyter / Dev Server', category: 'web' },
  { port: 9000, label: 'PHP-FPM / MinIO', category: 'web' },
  { port: 3306, label: 'MySQL', category: 'database' },
  { port: 5432, label: 'PostgreSQL', category: 'database' },
  { port: 6379, label: 'Redis', category: 'database' },
  { port: 27017, label: 'MongoDB', category: 'database' },
];

export function getDevPortMetadata(port) {
  return DEV_PORT_CATALOG.find((item) => item.port === port) || null;
}

export function scanDevPorts({ includeDatabases = true } = {}) {
  const targetPorts = DEV_PORT_CATALOG
    .filter((item) => includeDatabases || item.category === 'web')
    .map((item) => item.port);

  const listening = getAllListeningPorts();

  return targetPorts
    .filter((port) => listening.has(port))
    .map((port) => {
      const entry = listening.get(port);
      const proc = getProcessDetails(entry.pid);
      const meta = getDevPortMetadata(port);
      return {
        port,
        occupied: true,
        pid: entry.pid,
        processName: proc.processName || entry.processName || 'Unknown',
        commandLine: proc.commandLine || '',
        path: proc.path || '',
        memoryBytes: proc.memoryBytes || 0,
        memoryFormatted: proc.memoryFormatted || '-',
        protocol: entry.protocol || 'TCP',
        localAddress: entry.localAddress || '0.0.0.0',
        state: entry.state || 'LISTENING',
        isSystemProcess: isSystemPid(entry.pid),
        devLabel: meta ? meta.label : 'Custom Service',
        category: meta ? meta.category : 'web',
      };
    });
}

export async function sweepDevPorts(options = {}) {
  const { includeDatabases = false, ...killOptions } = options;
  const active = scanDevPorts({ includeDatabases });

  if (active.length === 0) {
    return [];
  }

  const portsToKill = active.map((item) => item.port);
  return freePorts(portsToKill, killOptions);
}
