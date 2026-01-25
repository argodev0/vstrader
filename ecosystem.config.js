module.exports = {
  apps: [
    {
      name: 'titanium-trading',
      script: 'node_modules/next/dist/bin/next',
      args: 'start',
      cwd: '/home/argo/vstrader',
      instances: 'max', // Use all available CPU cores
      exec_mode: 'cluster', // Enable cluster mode for load balancing
      watch: false, // Don't watch files in production
      max_memory_restart: '2G', // Restart if memory exceeds 2GB (increased for trading app)
      
      // Auto-restart configuration - Fault Tolerant
      autorestart: true,
      max_restarts: 100, // Max restarts before stopping (increased)
      min_uptime: '5s', // Reduced to restart faster on immediate crashes
      restart_delay: 2000, // Wait 2s between restarts (reduced for faster recovery)
      
      // Exponential backoff restart delay
      exp_backoff_restart_delay: 100, // Start with 100ms, doubles each restart
      
      // Kill timeout
      kill_timeout: 5000, // Wait 5s for graceful shutdown
      
      // Listen timeout
      listen_timeout: 8000, // Wait 8s for app to listen on port
      
      // Environment variables
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
      },
      
      // Logging - Fault Tolerant
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      error_file: '/home/argo/vstrader/logs/error.log',
      out_file: '/home/argo/vstrader/logs/out.log',
      merge_logs: true,
      log_type: 'json', // Structured logging for better debugging
      
      // Health monitoring
      exp_backoff_restart_delay: 100, // Exponential backoff on restarts
      
      // Graceful shutdown
      kill_timeout: 5000,
      listen_timeout: 10000,
    },
  ],
};
