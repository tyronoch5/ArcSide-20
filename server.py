
#!/usr/bin/env python3
"""
ArcSide™ API Server
Python Flask server with OpenAI integration for AI-powered welding features
"""

import os
import json
import sys
from http.server import HTTPServer, SimpleHTTPRequestHandler
from urllib.parse import urlparse
import mimetypes

# Try to import OpenAI, but make it optional
try:
    from openai import OpenAI
    OPENAI_AVAILABLE = True
    client = OpenAI(api_key=os.getenv('OPENAI_API_KEY')) if os.getenv('OPENAI_API_KEY') else None
except ImportError:
    OPENAI_AVAILABLE = False
    client = None
    print("Warning: OpenAI package not available. AI features will be disabled.")

class ArcSideAPIHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory='.', **kwargs)
    
    def do_OPTIONS(self):
        """Handle preflight CORS requests"""
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()
    
    def do_POST(self):
        """Handle POST requests for API endpoints"""
        parsed_path = urlparse(self.path)
        
        if parsed_path.path == '/api/openai':
            self.handle_openai_request()
        else:
            self.send_error(404, "API endpoint not found")
    
    def do_GET(self):
        """Handle GET requests - serve static files"""
        try:
            # Add CORS headers for all responses
            parsed_path = urlparse(self.path)
            file_path = parsed_path.path
            
            # Default to index.html for root path
            if file_path == '/':
                file_path = '/index.html'
            
            # Remove leading slash and serve from current directory
            local_path = file_path.lstrip('/')
            
            # Security check - prevent directory traversal
            if '..' in local_path or local_path.startswith('/'):
                self.send_error(403, "Forbidden")
                return
            
            try:
                with open(local_path, 'rb') as f:
                    content = f.read()
                
                # Determine content type
                content_type, _ = mimetypes.guess_type(local_path)
                if content_type is None:
                    content_type = 'text/plain'
                
                self.send_response(200)
                self.send_header('Content-Type', content_type)
                self.send_header('Access-Control-Allow-Origin', '*')
                self.end_headers()
                self.wfile.write(content)
                
            except FileNotFoundError:
                self.send_error(404, "File not found")
            except Exception as e:
                print(f"Error serving file {local_path}: {e}")
                self.send_error(500, "Internal server error")
                
        except Exception as e:
            print(f"Error in do_GET: {e}")
            self.send_error(500, "Internal server error")
    
    def handle_openai_request(self):
        """Handle OpenAI API requests"""
        try:
            # Check if OpenAI is available
            if not OPENAI_AVAILABLE or not client:
                self.send_response(200)
                self.send_header('Content-Type', 'application/json')
                self.send_header('Access-Control-Allow-Origin', '*')
                self.end_headers()
                
                error_response = {
                    "content": "AI features are currently unavailable. Please configure your OpenAI API key or check your internet connection."
                }
                self.wfile.write(json.dumps(error_response).encode('utf-8'))
                return
            
            # Read request body
            content_length = int(self.headers.get('Content-Length', 0))
            post_data = self.rfile.read(content_length)
            
            # Parse JSON data
            try:
                data = json.loads(post_data.decode('utf-8'))
            except json.JSONDecodeError:
                self.send_error(400, "Invalid JSON")
                return
            
            prompt = data.get('prompt')
            system_message = data.get('systemMessage', '')
            
            if not prompt:
                self.send_error(400, "Prompt is required")
                return
            
            # Make request to OpenAI
            try:
                response = client.chat.completions.create(
                    model="gpt-4",
                    messages=[
                        {"role": "system", "content": system_message or "You are a helpful welding and fabrication expert assistant."},
                        {"role": "user", "content": prompt}
                    ],
                    max_tokens=2000,
                    temperature=0.7
                )
                
                content = response.choices[0].message.content
                
                # Send successful response
                self.send_response(200)
                self.send_header('Content-Type', 'application/json')
                self.send_header('Access-Control-Allow-Origin', '*')
                self.end_headers()
                
                response_data = {"content": content}
                self.wfile.write(json.dumps(response_data).encode('utf-8'))
                
            except Exception as e:
                print(f"OpenAI API Error: {e}", file=sys.stderr)
                
                # Send a fallback response instead of error
                self.send_response(200)
                self.send_header('Content-Type', 'application/json')
                self.send_header('Access-Control-Allow-Origin', '*')
                self.end_headers()
                
                fallback_response = {
                    "content": f"AI service temporarily unavailable. Error: {str(e)}"
                }
                self.wfile.write(json.dumps(fallback_response).encode('utf-8'))
                
        except Exception as e:
            print(f"Request handling error: {e}", file=sys.stderr)
            self.send_error(500, "Internal server error")

def run_server():
    """Run the ArcSide API server"""
    port = int(os.getenv('PORT', 5000))
    server_address = ('0.0.0.0', port)
    
    httpd = HTTPServer(server_address, ArcSideAPIHandler)
    print(f"ArcSide™ API Server running on http://0.0.0.0:{port}")
    print("Serving static files and AI-powered API endpoints")
    print("Press Ctrl+C to stop the server")
    
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nShutdown requested, closing server...")
        httpd.server_close()

if __name__ == "__main__":
    run_server()
