from rest_framework import viewsets, status
from rest_framework.decorators import api_view
from rest_framework.response import Response
from .models import Counter, Counter1Ticket, Counter2Ticket, Counter3Ticket, CrowdRecord, RoutingLog, Person
from django.utils import timezone
from django.db.models import Count, Q
from itertools import chain
from django.core.mail import send_mail
from django.conf import settings
import os

# SMS and Email Sending Utilities
def send_sms_notification(phone_number, message):
    """Send SMS using Twilio"""
    try:
        if not settings.TWILIO_ACCOUNT_SID or not settings.TWILIO_AUTH_TOKEN:
            print(f"[SMS] Twilio not configured. Would send to {phone_number}: {message}")
            return True
        
        from twilio.rest import Client
        client = Client(settings.TWILIO_ACCOUNT_SID, settings.TWILIO_AUTH_TOKEN)
        message_obj = client.messages.create(
            body=message,
            from_=settings.TWILIO_PHONE_NUMBER,
            to=phone_number
        )
        print(f"[SMS] Sent to {phone_number}: {message_obj.sid}")
        return True
    except Exception as e:
        print(f"[SMS Error] {str(e)}")
        return False

def send_email_notification(email_address, subject, message_body, ticket_number=None):
    """Send email notification"""
    try:
        html_content = f"""
        <html>
            <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
                    <h1>Queue Management System</h1>
                </div>
                <div style="padding: 30px; background-color: #f5f5f5;">
                    <h2 style="color: #333;">Your Ticket Notification</h2>
                    {f'<p style="font-size: 24px; color: #667eea; font-weight: bold; text-align: center;">Ticket #: {ticket_number}</p>' if ticket_number else ''}
                    <p style="font-size: 16px; color: #666; line-height: 1.6;">{message_body}</p>
                    <hr style="border: none; height: 1px; background-color: #ddd; margin: 20px 0;">
                    <p style="font-size: 12px; color: #999; text-align: center;">
                        This is an automated notification. Please do not reply.
                    </p>
                </div>
            </body>
        </html>
        """
        
        send_mail(
            subject=subject,
            message=message_body,
            html_message=html_content,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[email_address],
            fail_silently=False
        )
        print(f"[Email] Sent to {email_address}")
        return True
    except Exception as e:
        print(f"[Email Error] {str(e)}")
        return False

@api_view(['GET'])
def api_root(request):
    """ Root API endpoint with links to all available endpoints """
    return Response({
        "message": "AI-Powered Autonomous Queue Management System API",
        "version": "1.0",
        "endpoints": {
            "system": {
                "active": "/api/system/active/",
                "description": "Get currently calling tickets across all counters"
            },
            "tickets": {
                "generate": "/api/tickets/",
                "batch_generate": "/api/batch-tickets/",
                "complete": "/api/tickets/{ticket_id}/complete/",
                "description": "Ticket generation and management"
            },
            "counters": {
                "call_next": "/api/counters/{counter_id}/call/",
                "description": "Call next ticket from a specific counter"
            },
            "analytics": {
                "dashboard": "/api/dashboard/",
                "crowd_log": "/api/crowd/",
                "description": "Analytics and crowd density tracking"
            }
        }
    })

# Initialize 3 counters if missing to ensure Load Balancing works instantly
def ensure_counters():
    if Counter.objects.count() == 0:
        Counter.objects.create(number=1)
        Counter.objects.create(number=2)
        Counter.objects.create(number=3)

def get_ticket_model_for_counter(counter_number):
    if counter_number == 1: return Counter1Ticket
    if counter_number == 2: return Counter2Ticket
    if counter_number == 3: return Counter3Ticket
    return None

def get_all_waiting_tickets_count():
    """ Sums up waiting counts from all independent tables """
    c1 = Counter1Ticket.objects.filter(status='waiting').count()
    c2 = Counter2Ticket.objects.filter(status='waiting').count()
    c3 = Counter3Ticket.objects.filter(status='waiting').count()
    return c1 + c2 + c3

def get_next_ticket_number():
    """ Safely calculates the next sequential ticket number for today by finding the highest assigned num """
    today = timezone.now().date()
    max_num = 0
    for Model in [Counter1Ticket, Counter2Ticket, Counter3Ticket]:
        # String ordering works perfectly for zero-padded formats like "A-001", "A-002"
        last_ticket = Model.objects.filter(created_at__date=today).order_by('-number').first()
        if last_ticket and last_ticket.number.startswith('A-'):
            try:
                num = int(last_ticket.number.split('-')[1])
                if num > max_num:
                    max_num = num
            except (ValueError, IndexError):
                pass
    return f"A-{max_num + 1:03d}"

@api_view(['POST'])
def generate_ticket(request):
    """ Standard one-off ticket generator with SMS/Email notifications """
    ensure_counters()
    name = request.data.get('name', 'Anonymous')
    phone_number = request.data.get('phone_number', '')
    email = request.data.get('email', '')
    face_data = request.data.get('face_data', '')
    
    new_number = get_next_ticket_number()
    
    counters = Counter.objects.filter(is_active=True)
    best_counter = None
    min_queue = float('inf')
    
    for counter in counters:
        Model = get_ticket_model_for_counter(counter.number)
        waiting = Model.objects.filter(status='waiting').count()
        if waiting < min_queue:
            min_queue = waiting
            best_counter = counter
            
    # Create ticket
    Model = get_ticket_model_for_counter(best_counter.number)
    ticket = Model.objects.create(
        number=new_number, 
        name=name,
        phone_number=phone_number,
        email=email,
        user_photo=face_data,
        assigned_counter_num=best_counter.number
    )
    
    # Save person info if provided
    if name and (phone_number or email):
        person, created = Person.objects.get_or_create(
            phone_number=phone_number or '',
            defaults={'name': name, 'email': email, 'face_data': face_data}
        )
    
    RoutingLog.objects.create(ticket_number=ticket.number, assigned_counter=best_counter, reason=f"Routed to Table {best_counter.number}")
    
    # Send notifications
    if phone_number:
        sms_msg = f"Your ticket {new_number} is ready. Please proceed to Counter {best_counter.number}. Expected wait: {min_queue * 5} mins."
        send_sms_notification(phone_number, sms_msg)
    
    if email:
        email_subject = f"Your Queue Ticket #{new_number} is Ready"
        email_body = f"Dear {name},\n\nYour ticket number is {new_number}.\n\nAssigned Counter: {best_counter.number}\nCurrent Queue: {min_queue} people\nEstimated Wait Time: {min_queue * 5} minutes\n\nPlease proceed to your assigned counter. Thank you!"
        send_email_notification(email, email_subject, email_body, new_number)
    
    return Response({
        "id": ticket.id,
        "number": ticket.number,
        "name": ticket.name,
        "phone": phone_number,
        "email": email,
        "assigned_counter": best_counter.number,
        "waiting": min_queue,
        "est_time": f"{min_queue * 5} mins",
        "notifications_sent": {
            "sms": bool(phone_number),
            "email": bool(email)
        }
    })

@api_view(['POST'])
def batch_generate_tickets(request):
    """ Autonomous Delta Tracker - Instantly generates multiple tickets across tables with notifications """
    ensure_counters()
    count = int(request.data.get('count', 1))
    name = request.data.get('name', 'Guest')
    phone_number = request.data.get('phone_number', '')
    email = request.data.get('email', '')
    face_data = request.data.get('face_data', '')
    
    generated_tickets = []
    
    for _ in range(count):
        new_number = get_next_ticket_number()
        
        # Immediate algorithmic evaluation
        counters = Counter.objects.filter(is_active=True)
        best_counter = None
        min_queue = float('inf')
        
        for counter in counters:
            Model = get_ticket_model_for_counter(counter.number)
            waiting = Model.objects.filter(status='waiting').count()
            if waiting < min_queue:
                min_queue = waiting
                best_counter = counter
                
        # PHYSICAL DATABASE INSERT into counter specific TABLE
        Model = get_ticket_model_for_counter(best_counter.number)
        ticket = Model.objects.create(
            number=new_number,
            name=name,
            phone_number=phone_number,
            email=email,
            user_photo=face_data,
            assigned_counter_num=best_counter.number
        )
        
        # Save person info if provided
        if name and (phone_number or email):
            person, created = Person.objects.get_or_create(
                phone_number=phone_number or '',
                defaults={'name': name, 'email': email, 'face_data': face_data}
            )
        
        RoutingLog.objects.create(ticket_number=ticket.number, assigned_counter=best_counter, reason=f"Autonomous Route to DB Table {best_counter.number}")
        
        # Send notifications
        if phone_number:
            sms_msg = f"Your ticket {new_number} is ready. Please proceed to Counter {best_counter.number}. Expected wait: {min_queue * 5} mins."
            send_sms_notification(phone_number, sms_msg)
        
        if email:
            email_subject = f"Your Queue Ticket #{new_number} is Ready"
            email_body = f"Dear {name},\n\nYour ticket number is {new_number}.\n\nAssigned Counter: {best_counter.number}\nCurrent Queue: {min_queue} people\nEstimated Wait Time: {min_queue * 5} minutes\n\nPlease proceed to your assigned counter. Thank you!"
            send_email_notification(email, email_subject, email_body, new_number)
        
        generated_tickets.append({
            "id": ticket.id,
            "number": ticket.number,
            "assigned_counter": best_counter.number,
            "waiting": min_queue,
            "notifications_sent": {
                "sms": bool(phone_number),
                "email": bool(email)
            }
        })
        
    return Response({"tickets": generated_tickets})

@api_view(['POST'])
def call_next(request, counter_id):
    """ Calls a ticket from its OWN independent table """
    Model = get_ticket_model_for_counter(int(counter_id))
    if not Model: return Response({"error": "Counter table not found"}, status=404)
    
    next_ticket = Model.objects.filter(status='waiting').order_by('created_at').first()
    if next_ticket:
        next_ticket.status = 'calling'
        next_ticket.save()
        return Response({
            "status": "success", 
            "ticket": next_ticket.number,
            "id": next_ticket.id
        })
    return Response({"status": "empty", "message": "Queue is empty in this counter table!"})

@api_view(['POST'])
def complete_ticket(request, ticket_id):
    """ Marks served across ALL tables by ID check """
    for Model in [Counter1Ticket, Counter2Ticket, Counter3Ticket]:
        ticket = Model.objects.filter(Q(number=ticket_id) | Q(id=ticket_id)).first()
        if ticket:
            ticket.status = 'served'
            ticket.served_at = timezone.now()
            ticket.save()
            return Response({"status": "success"})
    return Response({"error": "Ticket not found"}, status=404)

@api_view(['GET'])
def get_active_system(request):
    """ Unites all tables to see who is calling across the entire system """
    t1 = Counter1Ticket.objects.filter(status='calling')
    t2 = Counter2Ticket.objects.filter(status='calling')
    t3 = Counter3Ticket.objects.filter(status='calling')
    
    # Merge querysets and sort by served/call time
    all_calling = sorted(
        chain(t1, t2, t3),
        key=lambda x: x.created_at, 
        reverse=True
    )[:5]
    
    history_data = [
        {"id": t.id, "number": t.number, "counter": t.assigned_counter_num} 
        for t in all_calling
    ]
        
    return Response({"calling": history_data, "waiting": get_all_waiting_tickets_count()})

@api_view(['GET'])
def get_dashboard_analytics(request):
    """ Comprehensive operations center data pulled from all 3 independent tables """
    ensure_counters()
    latest_crowd = CrowdRecord.objects.order_by('-timestamp').first()
    
    # Counter Loads
    load_matrix = []
    for num in [1, 2, 3]:
        Model = get_ticket_model_for_counter(num)
        load_matrix.append({
            "number": num,
            "queue_size": Model.objects.filter(status='waiting').count(),
            "is_active": True
        })
    
    logs = RoutingLog.objects.order_by('-timestamp')[:10]
    log_data = [{"ticket": l.ticket_number, "assigned_to": f"Counter {l.assigned_counter.number}", "reason": l.reason, "time": l.timestamp} for l in logs]
    
    return Response({
        "crowd_status": {
            "count": latest_crowd.face_count if latest_crowd else 0,
            "category": latest_crowd.category if latest_crowd else "Easy"
        },
        "counters": load_matrix,
        "total_waiting": get_all_waiting_tickets_count(),
        "routing_logs": log_data
    })

@api_view(['POST'])
def log_crowd(request):
    face_count = request.data.get('face_count', 0)
    category = "Easy"
    if face_count <= 3: category = "Easy"
    elif face_count <= 5: category = "Medium"
    elif face_count <= 7: category = "Hard"
    else: category = "Critical"
    CrowdRecord.objects.create(face_count=face_count, category=category)
    return Response({"status": "logged", "category": category})
