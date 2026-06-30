import base64
import json
from PIL import Image, ImageDraw, ImageFont
import io
import sys
import os

# Add app to path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from app.services.ai import extract_resume_data, generate_roast

def create_test_image():
    # Create a large image to simulate a 150 DPI resume page
    img = Image.new('RGB', (1275, 1650), color=(255, 255, 255))
    d = ImageDraw.Draw(img)
    d.text((100, 100), "Candidate Name: John Doe", fill=(0, 0, 0))
    d.text((100, 150), "Skills: Python, Docker, AI, Ollama", fill=(0, 0, 0))
    d.text((100, 200), "Experience: Staff Engineer at TechCorp", fill=(0, 0, 0))
    
    # Save to bytes
    img_byte_arr = io.BytesIO()
    img.save(img_byte_arr, format='JPEG')
    img_byte_arr = img_byte_arr.getvalue()
    
    return base64.b64encode(img_byte_arr).decode('utf-8')

def run_test():
    print("Creating test image...")
    img_b64 = create_test_image()
    
    print(f"Image base64 length: {len(img_b64)}")
    
    print("\n--- Testing Qwen2.5-VL Extraction ---")
    extracted_data = extract_resume_data([img_b64])
    
    if not extracted_data:
        print("EXTRACTION FAILED!")
        return
        
    print("EXTRACTION SUCCESS!")
    print(extracted_data.model_dump_json(indent=2))
    
    print("\n--- Testing Mistral Roast ---")
    roast = generate_roast(extracted_data)
    
    if not roast:
        print("ROAST FAILED!")
        return
        
    print("ROAST SUCCESS!")
    print(roast)

if __name__ == "__main__":
    run_test()
