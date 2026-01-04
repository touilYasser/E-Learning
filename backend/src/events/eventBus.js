const amqp = require('amqplib');
const redis = require('../config/redis');

/**
 * Event Bus for asynchronous communication between services
 * Uses RabbitMQ for message queue and Redis for event history
 */
class EventBus {
  constructor() {
    this.connection = null;
    this.channel = null;
    this.exchange = 'cipher_pol_events';
    this.queues = new Map();
    this.handlers = new Map();
    this.isConnected = false;
  }

  /**
   * Connect to RabbitMQ
   */
  async connect() {
    try {
      // Build RabbitMQ URL with credentials
      let rabbitmqUrl = process.env.RABBITMQ_URL;
      
      if (!rabbitmqUrl) {
        const rabbitmqUser = process.env.RABBITMQ_USER || 'admin';
        const rabbitmqPassword = process.env.RABBITMQ_PASSWORD || 'cipher_pol_2025';
        const rabbitmqHost = process.env.RABBITMQ_HOST || 'localhost';
        const rabbitmqPort = process.env.RABBITMQ_PORT || 5672;
        rabbitmqUrl = `amqp://${rabbitmqUser}:${rabbitmqPassword}@${rabbitmqHost}:${rabbitmqPort}`;
        console.log(`🔌 Connecting to RabbitMQ at ${rabbitmqHost}:${rabbitmqPort}...`);
      } else {
        console.log(`🔌 Connecting to RabbitMQ (using RABBITMQ_URL)...`);
      }
      
      this.connection = await amqp.connect(rabbitmqUrl);
      this.channel = await this.connection.createChannel();
      
      // Declare exchange
      await this.channel.assertExchange(this.exchange, 'topic', {
        durable: true
      });

      this.isConnected = true;
      console.log('✅ Event Bus connected to RabbitMQ');

      // Handle connection errors
      this.connection.on('error', (err) => {
        console.error('❌ RabbitMQ connection error:', err);
        this.isConnected = false;
      });

      this.connection.on('close', () => {
        console.log('⚠️ RabbitMQ connection closed');
        this.isConnected = false;
      });

      return true;
    } catch (error) {
      console.error('❌ Failed to connect to RabbitMQ:', error.message);
      console.log('⚠️  Event Bus will work in fallback mode (direct calls)');
      this.isConnected = false;
      return false;
    }
  }

  /**
   * Emit an event
   */
  async emit(eventType, data, options = {}) {
    const event = {
      type: eventType,
      data,
      timestamp: new Date().toISOString(),
      id: `${eventType}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    };

    // Try to publish to RabbitMQ
    if (this.isConnected && this.channel) {
      try {
        const routingKey = eventType.replace(/\./g, '_');
        await this.channel.publish(
          this.exchange,
          routingKey,
          Buffer.from(JSON.stringify(event)),
          {
            persistent: true,
            ...options
          }
        );
        
        // Store event in Redis for history (optional)
        try {
          if (redis && (redis.isOpen || (typeof redis.connect === 'function'))) {
            if (!redis.isOpen && typeof redis.connect === 'function') {
              await redis.connect();
            }
            if (redis.isOpen) {
              await redis.lPush(`events:${eventType}`, JSON.stringify(event));
              await redis.lTrim(`events:${eventType}`, 0, 99); // Keep last 100 events
              await redis.expire(`events:${eventType}`, 86400); // 24 hours
            }
          }
        } catch (redisError) {
          // Ignorer silencieusement si Redis n'est pas disponible
        }

        return true;
      } catch (error) {
        console.error('Error publishing event to RabbitMQ:', error);
        // Fallback to direct handler calls
        return this.fallbackEmit(eventType, data);
      }
    } else {
      // Fallback mode: call handlers directly
      return this.fallbackEmit(eventType, data);
    }
  }

  /**
   * Fallback: call handlers directly when RabbitMQ is not available
   */
  async fallbackEmit(eventType, data) {
    const handlers = this.handlers.get(eventType) || [];
    
    // Execute handlers asynchronously (non-blocking)
    Promise.all(
      handlers.map(handler => {
        try {
          return handler(data);
        } catch (error) {
          console.error(`Error in handler for ${eventType}:`, error);
          return null;
        }
      })
    ).catch(err => {
      console.error('Error executing fallback handlers:', err);
    });

    return true;
  }

  /**
   * Subscribe to an event
   */
  async subscribe(eventType, handler, queueName = null) {
    if (!handler || typeof handler !== 'function') {
      throw new Error('Handler must be a function');
    }

    // Store handler for fallback mode
    if (!this.handlers.has(eventType)) {
      this.handlers.set(eventType, []);
    }
    this.handlers.get(eventType).push(handler);

    // If RabbitMQ is connected, set up queue
    if (this.isConnected && this.channel) {
      try {
        const queue = queueName || `queue_${eventType}_${Date.now()}`;
        const routingKey = eventType.replace(/\./g, '_');

        // Assert queue
        await this.channel.assertQueue(queue, {
          durable: true
        });

        // Bind queue to exchange
        await this.channel.bindQueue(queue, this.exchange, routingKey);

        // Consume messages
        await this.channel.consume(queue, async (msg) => {
          if (msg) {
            try {
              const event = JSON.parse(msg.content.toString());
              await handler(event.data);
              this.channel.ack(msg);
            } catch (error) {
              console.error(`Error processing event ${eventType}:`, error);
              // Reject and requeue (with retry limit)
              this.channel.nack(msg, false, true);
            }
          }
        }, {
          noAck: false
        });

        this.queues.set(eventType, queue);
        console.log(`✅ Subscribed to event: ${eventType}`);
        return true;
      } catch (error) {
        console.error(`Error subscribing to ${eventType}:`, error);
        return false;
      }
    }

    return true;
  }

  /**
   * Unsubscribe from an event
   */
  async unsubscribe(eventType) {
    this.handlers.delete(eventType);
    
    if (this.queues.has(eventType) && this.channel) {
      const queue = this.queues.get(eventType);
      await this.channel.deleteQueue(queue);
      this.queues.delete(eventType);
    }
  }

  /**
   * Close connection
   */
  async close() {
    try {
      if (this.channel) {
        await this.channel.close();
      }
      if (this.connection) {
        await this.connection.close();
      }
      this.isConnected = false;
      console.log('👋 Event Bus closed');
    } catch (error) {
      console.warn('⚠️  Erreur lors de la fermeture de l\'Event Bus:', error.message);
      this.isConnected = false;
    }
  }
}

// Singleton instance
const eventBus = new EventBus();

module.exports = eventBus;

