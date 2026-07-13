/**
 * sheetEngine.js
 * Core spreadsheet data structures, coordinate conversions, and formula evaluation engine.
 */

class SheetEngine {
    constructor(cols = 26, rows = 50) {
        this.cols = cols;
        this.rows = rows;
        this.worksheets = {
            'Portfolio': {},
            'Metadata': {}
        };
        this.currentWorksheet = 'Portfolio';
        this.evaluating = new Set(); // For cycle detection
    }

    get cells() {
        return this.worksheets[this.currentWorksheet] || {};
    }

    // Helper: Convert A1 notation to zero-based { col, row }
    static parseAddress(address) {
        const match = address.toUpperCase().match(/^([A-Z]+)([0-9]+)$/);
        if (!match) return null;
        
        const colStr = match[1];
        const rowStr = match[2];
        
        let col = 0;
        for (let i = 0; i < colStr.length; i++) {
            col = col * 26 + (colStr.charCodeAt(i) - 64);
        }
        col -= 1; // 0-indexed
        
        const row = parseInt(rowStr, 10) - 1; // 0-indexed
        
        return { col, row };
    }

    // Helper: Convert zero-based { col, row } to A1 notation
    static toAddress(col, row) {
        let colStr = '';
        let temp = col + 1;
        while (temp > 0) {
            let rem = (temp - 1) % 26;
            colStr = String.fromCharCode(65 + rem) + colStr;
            temp = Math.floor((temp - rem) / 26);
        }
        return `${colStr}${row + 1}`;
    }

    // Helper: Parse range string (e.g. "A1:B3") to start/end coordinates
    static parseRange(rangeStr) {
        const parts = rangeStr.split(':');
        if (parts.length === 1) {
            const addr = SheetEngine.parseAddress(parts[0]);
            if (!addr) return null;
            return {
                startCol: addr.col,
                startRow: addr.row,
                endCol: addr.col,
                endRow: addr.row
            };
        } else if (parts.length === 2) {
            const start = SheetEngine.parseAddress(parts[0]);
            const end = SheetEngine.parseAddress(parts[1]);
            if (!start || !end) return null;
            return {
                startCol: Math.min(start.col, end.col),
                startRow: Math.min(start.row, end.row),
                endCol: Math.max(start.col, end.col),
                endRow: Math.max(start.row, end.row)
            };
        }
        return null;
    }

    // Check if an address is inside a range
    static isAddressInRange(address, rangeStr) {
        const addr = SheetEngine.parseAddress(address);
        const range = SheetEngine.parseRange(rangeStr);
        if (!addr || !range) return false;
        return addr.col >= range.startCol && 
               addr.col <= range.endCol && 
               addr.row >= range.startRow && 
               addr.row <= range.endRow;
    }

    // Get list of all cell addresses inside a range
    static getAddressesInRange(rangeStr) {
        const range = SheetEngine.parseRange(rangeStr);
        if (!range) return [];
        const addresses = [];
        for (let r = range.startRow; r <= range.endRow; r++) {
            for (let c = range.startCol; c <= range.endCol; c++) {
                addresses.push(SheetEngine.toAddress(c, r));
            }
        }
        return addresses;
    }

    // Set raw value of a cell
    setCell(address, rawValue) {
        const addr = SheetEngine.parseAddress(address);
        if (!addr || addr.col < 0 || addr.col >= this.cols || addr.row < 0 || addr.row >= this.rows) {
            return;
        }

        const normalizedAddress = address.toUpperCase();
        if (!this.cells[normalizedAddress]) {
            this.cells[normalizedAddress] = { raw: '', value: '', formatted: '' };
        }

        this.cells[normalizedAddress].raw = rawValue;
        this.recalculateAll();
    }

    // Clear a cell
    clearCell(address) {
        const normalizedAddress = address.toUpperCase();
        if (this.cells[normalizedAddress]) {
            delete this.cells[normalizedAddress];
            this.recalculateAll();
        }
    }

    // Get cell object
    getCell(address) {
        return this.cells[address.toUpperCase()] || { raw: '', value: '', formatted: '' };
    }

    // Recalculate all cell values in all sheets
    recalculateAll() {
        const originalSheet = this.currentWorksheet;
        
        for (const sheetName of Object.keys(this.worksheets)) {
            this.currentWorksheet = sheetName;
            this.evaluating.clear();
            const evaluated = {};

            const evaluateCell = (address) => {
                const normalized = address.toUpperCase();
                if (evaluated[normalized] !== undefined) {
                    return evaluated[normalized];
                }

                if (this.evaluating.has(normalized)) {
                    return '#REF!';
                }

                const cell = this.cells[normalized];
                if (!cell || !cell.raw) {
                    evaluated[normalized] = '';
                    return '';
                }

                const raw = cell.raw.trim();
                if (!raw.startsWith('=')) {
                    let val = raw;
                    if (val !== '' && !isNaN(val)) {
                        val = Number(val);
                    }
                    cell.value = val;
                    evaluated[normalized] = val;
                    return val;
                }

                this.evaluating.add(normalized);
                try {
                    const formulaResult = this.evaluateFormula(raw.substring(1), evaluateCell);
                    cell.value = formulaResult;
                    evaluated[normalized] = formulaResult;
                } catch (err) {
                    cell.value = '#ERROR!';
                    evaluated[normalized] = '#ERROR!';
                } finally {
                    this.evaluating.delete(normalized);
                }

                return cell.value;
            };

            for (const address of Object.keys(this.cells)) {
                evaluateCell(address);
            }
        }
        
        this.currentWorksheet = originalSheet;
    }

    // Evaluate a formula string (excluding the leading '=')
    evaluateFormula(formula, evalCellFn) {
        const cleaned = formula.trim();

        // 1. Check for functions: SUM, AVERAGE, COUNT, MIN, MAX
        const funcMatch = cleaned.match(/^(SUM|AVERAGE|COUNT|MIN|MAX)\(([A-Z0-9:]+)\)$/i);
        if (funcMatch) {
            const funcName = funcMatch[1].toUpperCase();
            const rangeStr = funcMatch[2].toUpperCase();
            const addresses = SheetEngine.getAddressesInRange(rangeStr);
            
            const values = addresses.map(addr => {
                const val = evalCellFn(addr);
                return (val !== '' && !isNaN(val)) ? Number(val) : null;
            }).filter(v => v !== null);

            if (funcName === 'SUM') {
                return values.reduce((sum, v) => sum + v, 0);
            }
            if (funcName === 'AVERAGE') {
                return values.length > 0 ? (values.reduce((sum, v) => sum + v, 0) / values.length) : 0;
            }
            if (funcName === 'COUNT') {
                return values.length;
            }
            if (funcName === 'MIN') {
                return values.length > 0 ? Math.min(...values) : 0;
            }
            if (funcName === 'MAX') {
                return values.length > 0 ? Math.max(...values) : 0;
            }
        }

        // 2. Standard math expression evaluation (e.g. A1 + B2 - 10)
        // Replace all cell tokens in formula with their values
        // Let's tokenize cell addresses (e.g. [A-Z]+[0-9]+) and substitute their values
        let expr = cleaned;
        const cellRegex = /\b([A-Z]+[0-9]+)\b/gi;
        
        expr = expr.replace(cellRegex, (match) => {
            const val = evalCellFn(match);
            if (val === '#REF!' || val === '#ERROR!') {
                throw new Error('Reference error');
            }
            if (val === '') return 0;
            if (isNaN(val)) {
                // If it's text, return it quoted if we are doing string operations, otherwise try to convert to 0
                return JSON.stringify(val);
            }
            return val;
        });

        // Safe evaluation check:
        // Strip string literals
        const noStrings = expr.replace(/"[^"]*"/g, '').replace(/'[^']*'/g, '');
        // Strip allowed function names (IF, AND, OR, NOT)
        const cleanedExpr = noStrings.replace(/\b(IF|AND|OR|NOT)\b/gi, '');
        // If there are any remaining alphabetical characters, block it for safety
        if (/[a-zA-Z_]/.test(cleanedExpr)) {
            return '#VALUE!';
        }

        // Allow comparison and logical symbols: >, <, >=, <=, ==, !=, &&, ||, !
        // Replace single '=' with '==' if it's not part of '>=', '<=', '!=', or '=='
        let evalExpr = expr.replace(/(?<![><!=])=(?!=)/g, '==');

        try {
            // Evaluates expression safely, passing logical helper functions
            const IF = (cond, val1, val2) => cond ? val1 : val2;
            const AND = (...args) => args.every(Boolean);
            const OR = (...args) => args.some(Boolean);
            const NOT = (val) => !val;
            
            const result = new Function('IF', 'AND', 'OR', 'NOT', `return (${evalExpr});`)(IF, AND, OR, NOT);
            if (typeof result === 'number' && isNaN(result)) {
                return '#VALUE!';
            }
            return typeof result === 'number' ? Math.round(result * 10000) / 10000 : result;
        } catch (e) {
            return '#ERROR!';
        }
    }
}

// Export for browser
window.SheetEngine = SheetEngine;
