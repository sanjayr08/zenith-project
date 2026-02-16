import time
import logging
from apscheduler.schedulers.background import BackgroundScheduler
from tools import get_expiring_drugs

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("pharmacy_scheduler")

def check_expiry_and_alert():
    """
    Daily job to check for expiring products and log an alert.
    In production, this would send an email or push notification.
    """
    logger.info("Running Daily Expiry Check...")
    try:
        # Check for Critical (10 days) and Warning (30 days)
        expiring = get_expiring_drugs(days=30)
        
        if isinstance(expiring, str): # Tool returns string on empty/error sometimes depending on impl
             if "No drugs" in expiring:
                 logger.info("No expiring drugs found.")
                 return
             else:
                 logger.error(f"Error checking expiry: {expiring}")
                 return

        critical_count = 0
        warning_count = 0
        
        for item in expiring:
            if item.get("severity") == "CRITICAL":
                critical_count += 1
            elif item.get("severity") == "WARNING":
                warning_count += 1
                
        if critical_count > 0 or warning_count > 0:
            alert_msg = f"ALERT: Found {critical_count} CRITICAL and {warning_count} WARNING expiring drugs."
            logger.warning(alert_msg)
            # Todo: send_email("admin@pharmacy.com", alert_msg, expiring)
        else:
            logger.info("Stock status healthy. No immediate expiries.")
            
    except Exception as e:
        logger.error(f"Job failed: {e}")

if __name__ == "__main__":
    scheduler = BackgroundScheduler()
    # Schedule to run every day at 8:00 AM
    # scheduler.add_job(check_expiry_and_alert, 'cron', hour=8, minute=0)
    
    # For demonstration/testing, run every 10 seconds
    scheduler.add_job(check_expiry_and_alert, 'interval', seconds=10)
    
    print("Scheduler started. Press Ctrl+C to exit.")
    scheduler.start()
    
    # Run the check immediately once for feedback
    check_expiry_and_alert()
    
    try:
        # Keep main thread alive
        while True:
            time.sleep(2)
    except (KeyboardInterrupt, SystemExit):
        scheduler.shutdown()
