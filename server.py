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
from openai import OpenAI

# Initialize OpenAI client with API key from environment
client = OpenAI(api_key=os.getenv('OPENAI_API_KEY'))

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
        # Add CORS headers for all responses
        if hasattr(super(), 'do_GET'):
            # Call parent's do_GET but intercept headers
            old_send_header = self.send_header
            def send_header_with_cors(header, value):
                old_send_header(header, value)
                if header.lower() == 'content-type':
                    old_send_header('Access-Control-Allow-Origin', '*')
            self.send_header = send_header
            super().do_GET()
            return
            
        super().do_GET()
    
    def handle_openai_request(self):
        """Handle OpenAI API requests"""
        try:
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
            
            # Check if OpenAI API key is available
            if not client.api_key:
                self.send_error(500, "OpenAI API key not configured")
                return
            
            # Make request to OpenAI
            try:
                response = client.chat.completions.create(
                    model="gpt-4o",  # the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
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
                self.send_error(500, f"OpenAI API Error: {str(e)}")
                
        except Exception as e:
            print(f"Request handling error: {e}", file=sys.stderr)
            self.send_error(500, "Internal server error")

def run_server():
    """Run the ArcSide API server"""
    port = int(os.getenv('PORT', 5000))
    server_address = ('0.0.0.0', port)
    
    httpd = HTTPServer(server_address, ArcSideAPIHandler)
    print(f"ArcSide™ API Server running on port {port}")
    print("Serving static files and AI-powered API endpoints")
    
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nShutdown requested, closing server...")
        httpd.server_close()

if __name__ == "__main__":
    run_server()