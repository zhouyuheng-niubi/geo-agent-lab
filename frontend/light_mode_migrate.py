import os
import re

TARGET_DIR = '<LOCAL_PATH>)'

CLASS_MAP = {
    # Backgrounds
    r'bg-\[\#030712\]': 'bg-white',
    r'bg-\[\#0b1221\]': 'bg-slate-50',
    r'bg-cyan-950.*?([\'\"\s\}])': r'bg-blue-50\1',
    r'bg-emerald-950.*?([\'\"\s\}])': r'bg-emerald-50\1',
    r'bg-fuchsia-950.*?([\'\"\s\}])': r'bg-fuchsia-50\1',
    r'bg-amber-950.*?([\'\"\s\}])': r'bg-amber-50\1',
    r'bg-rose-950.*?([\'\"\s\}])': r'bg-rose-50\1',

    # Borders
    r'border-cyan-900.*?([\'\"\s\}])': r'border-blue-100\1',
    r'border-cyan-800': 'border-slate-200',
    r'border-cyan-700': 'border-slate-300',
    r'border-cyan-600': 'border-slate-300',
    r'border-cyan-500\/50': 'border-blue-300/50',
    r'border-cyan-500\/40': 'border-blue-300/50',
    r'border-cyan-500\/30': 'border-blue-300/50',
    r'border-cyan-500': 'border-blue-400',
    
    r'border-emerald-900.*?([\'\"\s\}])': r'border-emerald-100\1',
    r'border-fuchsia-900.*?([\'\"\s\}])': r'border-fuchsia-100\1',
    r'border-amber-900.*?([\'\"\s\}])': r'border-amber-100\1',

    # Text Colors
    r'text-cyan-50([\'\"\s\}])': r'text-slate-900\1',
    r'text-cyan-100([\'\"\s\}])': r'text-slate-800\1',
    r'text-cyan-300': 'text-slate-600',
    r'text-cyan-400': 'text-blue-600',
    r'text-cyan-500': 'text-blue-500',
    r'text-cyan-600': 'text-blue-600',
    r'text-cyan-700': 'text-slate-500',
    r'text-cyan-800': 'text-slate-400',
    r'text-cyan-900': 'text-slate-300',

    r'text-emerald-400': 'text-emerald-600',
    r'text-emerald-300': 'text-emerald-500',
    r'text-emerald-500': 'text-emerald-500',
    
    r'text-amber-400': 'text-amber-600',
    r'text-amber-500': 'text-amber-500',

    r'text-fuchsia-400': 'text-fuchsia-600',
    r'text-fuchsia-500': 'text-fuchsia-500',

    r'text-rose-400': 'text-rose-600',
    r'text-rose-500': 'text-rose-500',
    r'text-rose-600': 'text-rose-600',
    
    # Text White specific for light mode should be slate-900 or slate-800
    r'text-white': 'text-slate-900',
    r'text-slate-400': 'text-slate-500',
    r'text-slate-500': 'text-slate-400', # invert light grey

    # Gradients
    r'from-cyan-300 via-cyan-400 to-blue-500': 'from-blue-600 via-indigo-600 to-violet-600',
    r'from-emerald-300 via-cyan-400 to-blue-500': 'from-emerald-600 via-teal-600 to-blue-600',
    r'from-cyan-900 to-blue-900': 'from-blue-50 to-indigo-50',
    r'from-fuchsia-900 to-purple-900': 'from-fuchsia-50 to-purple-50',
    r'from-emerald-900 to-cyan-900': 'from-emerald-50 to-teal-50',
    r'from-cyan-600 to-blue-700': 'from-blue-500 to-indigo-600',
    r'from-emerald-600 to-cyan-700': 'from-emerald-500 to-teal-600',

    # Hovers
    r'hover:bg-cyan-950.*?([\'\"\s\}])': r'hover:bg-blue-50\1',
    r'hover:bg-cyan-900.*?([\'\"\s\}])': r'hover:bg-blue-100\1',
    r'hover:bg-cyan-800.*?([\'\"\s\}])': r'hover:bg-blue-200\1',
    r'hover:bg-emerald-900.*?([\'\"\s\}])': r'hover:bg-emerald-100\1',
    r'hover:bg-emerald-950.*?([\'\"\s\}])': r'hover:bg-emerald-50\1',
    r'hover:border-cyan-600\/60': 'hover:border-blue-300',
    r'hover:border-cyan-500.*?([\'\"\s\}])': r'hover:border-blue-400\1',
    r'hover:border-emerald-500.*?([\'\"\s\}])': r'hover:border-emerald-400\1',
    
    r'hover:text-cyan-50': 'hover:text-blue-700',
    r'hover:text-cyan-100': 'hover:text-blue-800',
    r'hover:text-cyan-300': 'hover:text-blue-600',
    r'hover:text-cyan-400': 'hover:text-blue-500',

    # Shadows
    r'shadow-\[0_0_.*?rgba.*?\]': 'shadow-sm',
    r'shadow-\[0_4px_.*?rgba.*?\]': 'shadow-md',
    r'shadow-\[inset_0_.*?rgba.*?\]': 'shadow-inner',
    r'drop-shadow-\[0_0_.*?rgba.*?\]': 'drop-shadow-sm',
    
    # Fill
    r'fill-cyan-950': 'fill-blue-50',

    # Specific tweaks for "tech-glass" borders and items that were inverted
    r'border-y-cyan-900\/50': 'border-y-slate-200',
    r'border-t-cyan-400\/80': 'border-t-blue-400',
    r'border-t-cyan-500': 'border-t-blue-500',
    
    # Specific layout colors
    r'bg-\[\#02040a\]': 'bg-white',
    r'bg-\[\#030712\]\/80': 'bg-white/80',
    r'bg-\[\#030712\]\/95': 'bg-white/95',
    r'bg-\[\#030712\]\/60': 'bg-white/60',
    r'bg-\[\#030712\]\/40': 'bg-slate-50/80',
}

def process_file(filepath):
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    original_content = content
    for pattern, replacement in CLASS_MAP.items():
        content = re.sub(pattern, replacement, content)

    # Some manual touchups
    content = content.replace('text-cyan-50/80', 'text-slate-600')
    content = content.replace('border-cyan-900', 'border-slate-200')
    content = content.replace('border-emerald-900', 'border-emerald-200')
    content = content.replace('border-fuchsia-900', 'border-fuchsia-200')
    content = content.replace('focus-visible:ring-cyan-500', 'focus-visible:ring-blue-500')
    content = content.replace('focus:ring-cyan-500', 'focus:ring-blue-500')
    content = content.replace('focus:bg-cyan-900/50', 'focus:bg-blue-50')
    content = content.replace('placeholder:text-cyan-900', 'placeholder:text-slate-400')
    content = content.replace('bg-[#0b1221]', 'bg-white')
    content = content.replace('bg-[#030712]', 'bg-slate-50')
    content = content.replace('text-cyan-50', 'text-slate-900')
    
    if content != original_content:
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(content)
        return True
    return False

def main():
    modified_count = 0
    for root, dirs, files in os.walk(TARGET_DIR):
        for file in files:
            if file.endswith('.tsx') or file.endswith('.ts'):
                if process_file(os.path.join(root, file)):
                    modified_count += 1
                    print(f"Modified: {file}")
    print(f"\nTotal files modified: {modified_count}")

if __name__ == '__main__':
    main()
