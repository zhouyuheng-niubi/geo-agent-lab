import os
import re

TARGET_DIR = '<LOCAL_PATH>)'

def process_file(filepath):
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    original = content
    # Replace anything matching shadow-[0_... with shadow-sm
    content = re.sub(r'shadow-\[0_[^\]]*\]', 'shadow-sm', content)
    # Replace anything matching drop-shadow-[0_... with drop-shadow-sm
    content = re.sub(r'drop-shadow-\[0_[^\]]*\]', 'drop-shadow-sm', content)
    # Background overrides
    content = re.sub(r'bg-\[\#030712\]/[0-9]+', 'bg-white/80', content)
    content = content.replace('bg-[#0b1221]', 'bg-white')
    content = content.replace('bg-[#030712]', 'bg-slate-50')
    content = content.replace('border-cyan-900', 'border-slate-200')
    content = content.replace('border-cyan-800', 'border-slate-300')
    
    if content != original:
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(content)
        return True
    return False

def main():
    modified = 0
    for root, dirs, files in os.walk(TARGET_DIR):
        for file in files:
            if file.endswith('.tsx'):
                if process_file(os.path.join(root, file)):
                    modified += 1
    print(f"Cleaned up {modified} files")

if __name__ == '__main__':
    main()
