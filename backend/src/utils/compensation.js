/**
 * Compensation Transaction Service
 * Gère les transactions de compensation en cas d'erreur dans une opération multi-DBs
 */

class CompensationService {
  /**
   * Execute operation with compensation
   * @param {Function} operation - Main operation to execute
   * @param {Function} compensation - Compensation function if operation fails
   * @param {Object} context - Context data for compensation
   */
  static async executeWithCompensation(operation, compensation, context = {}) {
    let operationResult = null;
    let operationCompleted = false;

    try {
      // Execute main operation
      operationResult = await operation();
      operationCompleted = true;
      return operationResult;
    } catch (error) {
      console.error('Operation failed, executing compensation:', error);
      
      // Execute compensation if operation failed
      if (!operationCompleted && compensation) {
        try {
          await compensation(context);
          console.log('✅ Compensation executed successfully');
        } catch (compError) {
          console.error('❌ Compensation failed:', compError);
          // Log for manual intervention
          await this.logCompensationFailure(context, error, compError);
        }
      }
      
      throw error;
    }
  }

  /**
   * Log compensation failure for manual intervention
   */
  static async logCompensationFailure(context, originalError, compensationError) {
    const logEntry = {
      timestamp: new Date().toISOString(),
      context,
      originalError: {
        message: originalError.message,
        stack: originalError.stack
      },
      compensationError: {
        message: compensationError.message,
        stack: compensationError.stack
      },
      status: 'requires_manual_intervention'
    };

    // Store in Redis for monitoring
    try {
      const redis = require('../config/redis');
      await redis.lPush('compensation:failures', JSON.stringify(logEntry));
      await redis.lTrim('compensation:failures', 0, 99); // Keep last 100
    } catch (error) {
      console.error('Failed to log compensation failure:', error);
    }

    // Also log to console
    console.error('⚠️ COMPENSATION FAILURE - Manual intervention required:', logEntry);
  }

  /**
   * Retry operation with exponential backoff
   */
  static async retryOperation(operation, maxRetries = 3, initialDelay = 1000) {
    let lastError;
    
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error;
        if (attempt < maxRetries - 1) {
          const delay = initialDelay * Math.pow(2, attempt);
          console.log(`Retry attempt ${attempt + 1}/${maxRetries} after ${delay}ms`);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }
    
    throw lastError;
  }
}

module.exports = CompensationService;

