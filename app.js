/**
 * app.js
 * Main UI Controller, Range Selection, Inline Editor, Toolbar Handlers, 
 * Conditional Formatting UI, Dropdown validation cells, and Live Chart.js Visualizer.
 * themed as an AI Home Computer Portfolio.
 */

// Application State
const COLS_COUNT = 10; // A to J
const ROWS_COUNT = 35; // 1 to 35
const sheet = new SheetEngine(COLS_COUNT, ROWS_COUNT);

let selectedCell = 'A1';
let selectionStart = { col: 0, row: 0 };
let selectionEnd = { col: 0, row: 0 };
let isDragging = false;
let editingCellEl = null;

// Manual styles applied to cells (e.g. { 'B2': { bold: true, align: 'center', color: '#ff0000', bg: '#eef2f3' } })
const cellStyles = {};

// Dropdown Configurations for specific ranges
const dropdownConfigs = {
    'Portfolio!C2:C16': ['Apple Silicon', 'Nvidia', 'Radeon']
};

// Conditional formatting rules per worksheet
const rulesMap = {
    'Portfolio': [
        {
            id: 'rule_cat_apple',
            range: 'C2:C16',
            type: 'TEXT_EQUAL',
            val1: 'Apple Silicon',
            val2: '',
            style: {
                bold: true,
                italic: false,
                underline: false,
                strikethrough: false,
                color: '#b06000',
                bg: '#fef7e0'
            }
        },
        {
            id: 'rule_cat_nvidia',
            range: 'C2:C16',
            type: 'TEXT_EQUAL',
            val1: 'Nvidia',
            val2: '',
            style: {
                bold: true,
                italic: false,
                underline: false,
                strikethrough: false,
                color: '#137333',
                bg: '#e6f4ea'
            }
        },
        {
            id: 'rule_cat_radeon',
            range: 'C2:C16',
            type: 'TEXT_EQUAL',
            val1: 'Radeon',
            val2: '',
            style: {
                bold: true,
                italic: false,
                underline: false,
                strikethrough: false,
                color: '#1a73e8',
                bg: '#e8f0fe'
            }
        },
        // Highlight high stock values (> 30) in soft green
        {
            id: 'rule_stock_high',
            range: 'D2:D16',
            type: 'NUMBER_GREATER_EQUAL',
            val1: '30',
            val2: '',
            style: {
                bold: false,
                italic: false,
                underline: false,
                strikethrough: false,
                color: '#137333',
                bg: '#e6f4ea'
            }
        },
        // Highlight low stock values (< 10) in warning red
        {
            id: 'rule_stock_low',
            range: 'D2:D16',
            type: 'NUMBER_LESS',
            val1: '10',
            val2: '',
            style: {
                bold: true,
                italic: false,
                underline: false,
                strikethrough: false,
                color: '#c5221f',
                bg: '#fce8e6'
            }
        }
    ],
    'Metadata': [
        // Highlight high TOPS scores (TOPS >= 200) in bold green specs
        {
            id: 'rule_tops_high',
            range: 'D2:D16',
            type: 'NUMBER_GREATER_EQUAL',
            val1: '200',
            val2: '',
            style: {
                bold: true,
                italic: false,
                underline: false,
                strikethrough: false,
                color: '#137333',
                bg: '#e6f4ea'
            }
        }
    ]
};

let editingRuleId = null;
let myChart = null;

// Get rules for active worksheet
function getActiveRules() {
    return rulesMap[sheet.currentWorksheet] || [];
}

// Initial setup on DOM Content Loaded
document.addEventListener('DOMContentLoaded', () => {
    buildGrid();
    seedDemoData();
    setupEventListeners();
    initChart();
    setupChartDragging();
    updateAllCellsDOM();
    updateSelectionVisuals();
    renderRulesList();
    renderTabsUI();
});

// Helper to check dropdown options
function getDropdownOptions(address) {
    const rangeKey = `${sheet.currentWorksheet}!${address}`;
    for (const [range, options] of Object.entries(dropdownConfigs)) {
        const [sheetName, cellRange] = range.split('!');
        if (sheetName === sheet.currentWorksheet && SheetEngine.isAddressInRange(address, cellRange)) {
            return options;
        }
    }
    return null;
}

// Render the Spreadsheet Grid Structure
function buildGrid() {
    const gridEl = document.getElementById('spreadsheet-grid');
    gridEl.innerHTML = '';
    
    // Set column widths dynamically for premium alignment and viewability
    gridEl.style.gridTemplateColumns = '40px 100px 190px 130px 100px 110px 110px 130px 140px 130px';
    
    // 1. Render Top-Left Corner
    const corner = document.createElement('div');
    corner.className = 'grid-header-corner';
    gridEl.appendChild(corner);
    
    // 2. Render Column Headers (A to J)
    for (let c = 0; c < COLS_COUNT; c++) {
        const colHeader = document.createElement('div');
        colHeader.className = 'grid-col-header';
        colHeader.textContent = String.fromCharCode(65 + c);
        colHeader.style.gridColumn = c + 2;
        colHeader.style.gridRow = 1;
        gridEl.appendChild(colHeader);
    }
    
    // 3. Render Row Headers & Cells
    for (let r = 0; r < ROWS_COUNT; r++) {
        const rowHeader = document.createElement('div');
        rowHeader.className = 'grid-row-header';
        rowHeader.textContent = r + 1;
        rowHeader.style.gridColumn = 1;
        rowHeader.style.gridRow = r + 2;
        gridEl.appendChild(rowHeader);
        
        for (let c = 0; c < COLS_COUNT; c++) {
            const cellAddress = SheetEngine.toAddress(c, r);
            const cellEl = document.createElement('div');
            cellEl.className = 'grid-cell align-left';
            cellEl.setAttribute('data-address', cellAddress);
            cellEl.setAttribute('data-col', c);
            cellEl.setAttribute('data-row', r);
            cellEl.style.gridColumn = c + 2;
            cellEl.style.gridRow = r + 2;
            
            gridEl.appendChild(cellEl);
        }
    }
}

// Seed the spreadsheet with Fictional AI Computers & Specifications Metadata
function seedDemoData() {
    // ----------------------------------------------------
    // TAB 1: Portfolio Seeding
    // ----------------------------------------------------
    sheet.currentWorksheet = 'Portfolio';
    
    // Title row
    sheet.setCell('A1', 'Product ID');
    sheet.setCell('B1', 'Product Name');
    sheet.setCell('C1', 'Category');
    sheet.setCell('D1', 'Stock Level');
    sheet.setCell('E1', 'Unit Cost ($)');
    sheet.setCell('F1', 'Retail Price ($)');
    sheet.setCell('G1', 'Total Inventory Value ($)');
    sheet.setCell('H1', 'Potential Profit ($)');
    sheet.setCell('I1', 'Specifications');

    // Bold column headers manually
    const headers = ['A1', 'B1', 'C1', 'D1', 'E1', 'F1', 'G1', 'H1', 'I1'];
    headers.forEach(addr => {
        cellStyles[`Portfolio!${addr}`] = { bold: true, align: 'center', bg: '#f1f3f4', color: '#3c4043' };
    });

    const products = [
        // Apple Silicon (5 items)
        { id: 'AS-MacAI-M3', name: 'Apple Mac AI Studio M3', cat: 'Apple Silicon', stock: '20', cost: '3999', retail: '4799' },
        { id: 'AS-MacPro-M3', name: 'Apple Mac Pro AI Max', cat: 'Apple Silicon', stock: '12', cost: '5499', retail: '6499' },
        { id: 'AS-MacMini-M3', name: 'Apple Mac Mini AI Pro', cat: 'Apple Silicon', stock: '35', cost: '1299', retail: '1599' },
        { id: 'AS-MacBook-M3', name: 'Apple MacBook Pro AI', cat: 'Apple Silicon', stock: '25', cost: '3199', retail: '3899' },
        { id: 'AS-iMacAI-M3', name: 'Apple iMac AI Edition', cat: 'Apple Silicon', stock: '15', cost: '1699', retail: '1999' },
        // Nvidia (5 items)
        { id: 'NV-TitanAI-X', name: 'Nvidia Titan AI Workstation', cat: 'Nvidia', stock: '18', cost: '4500', retail: '5500' },
        { id: 'NV-RTX4090-W', name: 'Nvidia RTX 4090 Creator', cat: 'Nvidia', stock: '30', cost: '2400', retail: '2999' },
        { id: 'NV-QuadroAI-W', name: 'Nvidia RTX 6000 Ada', cat: 'Nvidia', stock: '8', cost: '7990', retail: '9200' },
        { id: 'NV-GeForce-S', name: 'Nvidia RTX 4080 AI Box', cat: 'Nvidia', stock: '40', cost: '1400', retail: '1699' },
        { id: 'NV-H100-Home', name: 'Nvidia H100 Developer Mini', cat: 'Nvidia', stock: '5', cost: '9500', retail: '11500' },
        // Radeon (5 items)
        { id: 'RD-RyzenAI-9', name: 'AMD Ryzen AI 9 System', cat: 'Radeon', stock: '22', cost: '2800', retail: '3400' },
        { id: 'RD-Radeon-AI', name: 'AMD Radeon Pro W7900', cat: 'Radeon', stock: '15', cost: '3600', retail: '4300' },
        { id: 'RD-Ryzen-Pro', name: 'AMD Threadripper AI Station', cat: 'Radeon', stock: '10', cost: '6200', retail: '7400' },
        { id: 'RD-Radeon-XT', name: 'AMD RX 7900 XTX Builder', cat: 'Radeon', stock: '28', cost: '1800', retail: '2199' },
        { id: 'RD-Radeon-W6', name: 'AMD Radeon Pro W7800', cat: 'Radeon', stock: '20', cost: '2200', retail: '2699' }
    ];

    products.forEach((p, idx) => {
        const row = idx + 2;
        sheet.setCell(`A${row}`, p.id);
        sheet.setCell(`B${row}`, p.name);
        sheet.setCell(`C${row}`, p.cat);
        sheet.setCell(`D${row}`, p.stock);
        sheet.setCell(`E${row}`, p.cost);
        sheet.setCell(`F${row}`, p.retail);
        sheet.setCell(`G${row}`, `=D${row}*E${row}`);
        sheet.setCell(`H${row}`, `=(F${row}-E${row})*D${row}`);
        sheet.setCell(`I${row}`, '👉 View Metadata');

        // Right-align numeric columns & center ID/link/category manually
        cellStyles[`Portfolio!A${row}`] = { align: 'center' };
        cellStyles[`Portfolio!C${row}`] = { align: 'center' };
        cellStyles[`Portfolio!D${row}`] = { align: 'right' };
        cellStyles[`Portfolio!E${row}`] = { align: 'right' };
        cellStyles[`Portfolio!F${row}`] = { align: 'right' };
        cellStyles[`Portfolio!G${row}`] = { align: 'right' };
        cellStyles[`Portfolio!H${row}`] = { align: 'right' };
        cellStyles[`Portfolio!I${row}`] = { align: 'center', underline: true, color: '#1a73e8' };
    });

    // Summary Totals Row (Row 17)
    sheet.setCell('A17', 'Total / Average');
    sheet.setCell('B17', '-');
    sheet.setCell('C17', '-');
    sheet.setCell('D17', '=SUM(D2:D16)');
    sheet.setCell('E17', '=AVERAGE(E2:E16)');
    sheet.setCell('F17', '=AVERAGE(F2:F16)');
    sheet.setCell('G17', '=SUM(G2:G16)');
    sheet.setCell('H17', '=SUM(H2:H16)');
    sheet.setCell('I17', '-');

    const totalRow = ['A17', 'B17', 'C17', 'D17', 'E17', 'F17', 'G17', 'H17', 'I17'];
    totalRow.forEach(addr => {
        cellStyles[`Portfolio!${addr}`] = { bold: true, bg: '#f8fafc', color: '#1e293b' };
    });
    cellStyles['Portfolio!D17'].align = 'right';
    cellStyles['Portfolio!E17'].align = 'right';
    cellStyles['Portfolio!F17'].align = 'right';
    cellStyles['Portfolio!G17'].align = 'right';
    cellStyles['Portfolio!H17'].align = 'right';

    // ----------------------------------------------------
    // TAB 2: Metadata Seeding
    // ----------------------------------------------------
    sheet.currentWorksheet = 'Metadata';

    sheet.setCell('A1', 'Product ID');
    sheet.setCell('B1', 'Chipset / TPU Model');
    sheet.setCell('C1', 'Memory Size / Type');
    sheet.setCell('D1', 'TOPS (AI Perf)');
    sheet.setCell('E1', 'Cooling System');
    sheet.setCell('F1', 'Navigation');

    const metaHeaders = ['A1', 'B1', 'C1', 'D1', 'E1', 'F1'];
    metaHeaders.forEach(addr => {
        cellStyles[`Metadata!${addr}`] = { bold: true, align: 'center', bg: '#f1f3f4', color: '#3c4043' };
    });

    const metadata = [
        { id: 'AS-MacAI-M3', chip: 'Apple M3 Ultra (64-Core GPU)', mem: '128GB Unified Memory', tops: '64', cooling: 'Active Dual-Fan' },
        { id: 'AS-MacPro-M3', chip: 'Apple M3 Max (40-Core GPU)', mem: '96GB Unified Memory', tops: '36', cooling: 'Blower Fan Chamber' },
        { id: 'AS-MacMini-M3', chip: 'Apple M3 Pro (18-Core GPU)', mem: '32GB Unified Memory', tops: '18', cooling: 'Single Radial Fan' },
        { id: 'AS-MacBook-M3', chip: 'Apple M3 Max (30-Core GPU)', mem: '64GB Unified Memory', tops: '36', cooling: 'Dual Jet-Flow' },
        { id: 'AS-iMacAI-M3', chip: 'Apple M3 (10-Core GPU)', mem: '24GB Unified Memory', tops: '18', cooling: 'Ultra-Quiet Fan' },

        { id: 'NV-TitanAI-X', chip: 'Nvidia Titan Ada RTX TPU', mem: '48GB GDDR6X', tops: '330', cooling: 'Vapor Chamber Hybrid' },
        { id: 'NV-RTX4090-W', chip: 'Nvidia RTX 4090 (AD102 Core)', mem: '24GB GDDR6X', tops: '165', cooling: 'Triple Axial Fans' },
        { id: 'NV-QuadroAI-W', chip: 'Nvidia RTX 6000 Ada TPU', mem: '48GB GDDR6 ECC', tops: '330', cooling: 'Premium Blower Enclosure' },
        { id: 'NV-GeForce-S', chip: 'Nvidia RTX 4080 (AD103 Core)', mem: '16GB GDDR6X', tops: '90', cooling: 'Standard Dual Axial' },
        { id: 'NV-H100-Home', chip: 'Nvidia H100 SXM AI Chipset', mem: '80GB HBM3 High-Speed', tops: '800', cooling: 'Direct liquid loop connector' },

        { id: 'RD-RyzenAI-9', chip: 'AMD Ryzen AI 9 HX 370 NPU', mem: '64GB LPDDR5X Shared', tops: '85', cooling: 'Dual Liquid-Metal Fans' },
        { id: 'RD-Radeon-AI', chip: 'AMD Radeon Pro W7900 RDNA3', mem: '48GB GDDR6 ECC', tops: '144', cooling: 'Active Dual Slot Blower' },
        { id: 'RD-Ryzen-Pro', chip: 'AMD Threadripper 7000 Series', mem: '256GB DDR5 RDIMM Registered', tops: '120', cooling: 'Tri-Fan Liquid Cooler' },
        { id: 'RD-Radeon-XT', chip: 'AMD RX 7900 XTX (Navi 31)', mem: '24GB GDDR6', tops: '120', cooling: 'Chamber Heatpipe Dual Fan' },
        { id: 'RD-Radeon-W6', chip: 'AMD Radeon Pro W7800 RDNA3', mem: '32GB GDDR6', tops: '95', cooling: 'Single Slot Active Fan' }
    ];

    metadata.forEach((m, idx) => {
        const row = idx + 2;
        sheet.setCell(`A${row}`, m.id);
        sheet.setCell(`B${row}`, m.chip);
        sheet.setCell(`C${row}`, m.mem);
        sheet.setCell(`D${row}`, m.tops);
        sheet.setCell(`E${row}`, m.cooling);
        sheet.setCell(`F${row}`, '👈 Back to Portfolio');

        cellStyles[`Metadata!A${row}`] = { align: 'center' };
        cellStyles[`Metadata!D${row}`] = { align: 'right' };
        cellStyles[`Metadata!F${row}`] = { align: 'center', underline: true, color: '#1a73e8' };
    });

    // Reset back to main tab by default
    sheet.currentWorksheet = 'Portfolio';
}

// Setup Interactive UI listeners
function setupEventListeners() {
    const gridEl = document.getElementById('spreadsheet-grid');
    const formulaInput = document.getElementById('formula-input');

    // 1. Grid Selection (Click & Drag)
    gridEl.addEventListener('mousedown', (e) => {
        const cellEl = e.target.closest('.grid-cell');
        if (!cellEl || cellEl.classList.contains('editing')) return;

        const col = parseInt(cellEl.getAttribute('data-col'), 10);
        const row = parseInt(cellEl.getAttribute('data-row'), 10);

        isDragging = true;
        selectionStart = { col, row };
        selectionEnd = { col, row };
        selectedCell = SheetEngine.toAddress(col, row);

        updateSelectionVisuals();
        updateFormulaBar();
        updateToolbarState();
        updateSummaryMetrics();
    });

    gridEl.addEventListener('mouseenter', (e) => {
        if (!isDragging) return;
        const cellEl = e.target.closest('.grid-cell');
        if (!cellEl) return;

        const col = parseInt(cellEl.getAttribute('data-col'), 10);
        const row = parseInt(cellEl.getAttribute('data-row'), 10);

        selectionEnd = { col, row };
        updateSelectionVisuals();
        updateSummaryMetrics();
    }, true);

    document.addEventListener('mouseup', () => {
        isDragging = false;
    });

    // 2. Cell Double Click (Enter Inline Edit Mode)
    gridEl.addEventListener('dblclick', (e) => {
        const cellEl = e.target.closest('.grid-cell');
        if (!cellEl || cellEl.classList.contains('editing')) return;
        enterEditMode(cellEl);
    });

    // 3. Grid cell click link router
    gridEl.addEventListener('click', (e) => {
        const cellEl = e.target.closest('.grid-cell');
        if (!cellEl || cellEl.classList.contains('editing')) return;
        
        const address = cellEl.getAttribute('data-address');
        const cell = sheet.getCell(address);
        const val = String(cell.value).trim();
        
        if (val === '👉 View Metadata') {
            switchSheet('Metadata');
        } else if (val === '👈 Back to Portfolio') {
            switchSheet('Portfolio');
        }
    });

    // 3b. Grid cell hover tooltip listeners for Metadata JSON
    const tooltipEl = document.getElementById('cell-tooltip');
    
    gridEl.addEventListener('mouseover', (e) => {
        const cellEl = e.target.closest('.grid-cell');
        if (!cellEl || cellEl.classList.contains('editing')) return;
        
        const tooltipData = cellEl.getAttribute('data-tooltip-json');
        if (tooltipData) {
            tooltipEl.textContent = tooltipData;
            tooltipEl.style.display = 'block';
            
            // Calculate screen position of the cell
            const rect = cellEl.getBoundingClientRect();
            // Position tooltip directly to the right of the cell, with a small padding
            tooltipEl.style.left = (rect.right + window.scrollX + 8) + 'px';
            tooltipEl.style.top = (rect.top + window.scrollY - 10) + 'px';
            
            // Trigger animation fade-in
            setTimeout(() => {
                tooltipEl.classList.add('visible');
            }, 10);
        }
    });

    gridEl.addEventListener('mouseout', (e) => {
        tooltipEl.classList.remove('visible');
        tooltipEl.style.display = 'none';
    });

    // Keydown navigation & editing
    document.getElementById('sheet-scroller').addEventListener('keydown', (e) => {
        if (editingCellEl) return;

        const addr = SheetEngine.parseAddress(selectedCell);
        if (!addr) return;
        let { col, row } = addr;

        if (e.key === 'ArrowUp') {
            if (row > 0) row--;
            e.preventDefault();
        } else if (e.key === 'ArrowDown') {
            if (row < ROWS_COUNT - 1) row++;
            e.preventDefault();
        } else if (e.key === 'ArrowLeft') {
            if (col > 0) col--;
            e.preventDefault();
        } else if (e.key === 'ArrowRight') {
            if (col < COLS_COUNT - 1) col++;
            e.preventDefault();
        } else if (e.key === 'Enter') {
            const cellEl = document.querySelector(`.grid-cell[data-address="${selectedCell}"]`);
            if (cellEl) enterEditMode(cellEl);
            e.preventDefault();
            return;
        } else if (e.key === 'Backspace' || e.key === 'Delete') {
            clearSelectedRange();
            e.preventDefault();
            return;
        } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
            const cellEl = document.querySelector(`.grid-cell[data-address="${selectedCell}"]`);
            if (cellEl) {
                enterEditMode(cellEl, e.key);
            }
            return;
        } else {
            return;
        }

        selectionStart = { col, row };
        selectionEnd = { col, row };
        selectedCell = SheetEngine.toAddress(col, row);
        updateSelectionVisuals();
        updateFormulaBar();
        updateToolbarState();
        updateSummaryMetrics();
    });

    // 4. Formula Bar Input
    formulaInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            const value = formulaInput.value;
            sheet.setCell(selectedCell, value);
            updateAllCellsDOM();
            updateSummaryMetrics();
            formulaInput.blur();
            document.getElementById('sheet-scroller').focus();
        }
    });

    // 5. Toolbar formatting buttons
    document.getElementById('btn-bold').addEventListener('click', () => toggleManualStyle('bold'));
    document.getElementById('btn-italic').addEventListener('click', () => toggleManualStyle('italic'));
    document.getElementById('btn-underline').addEventListener('click', () => toggleManualStyle('underline'));
    document.getElementById('btn-strikethrough').addEventListener('click', () => toggleManualStyle('strikethrough'));

    document.getElementById('btn-align-left').addEventListener('click', () => setManualAlignment('left'));
    document.getElementById('btn-align-center').addEventListener('click', () => setManualAlignment('center'));
    document.getElementById('btn-align-right').addEventListener('click', () => setManualAlignment('right'));

    const textColorPicker = document.getElementById('text-color-picker');
    const fillColorPicker = document.getElementById('fill-color-picker');

    document.getElementById('btn-text-color').addEventListener('click', () => textColorPicker.click());
    document.getElementById('btn-fill-color').addEventListener('click', () => fillColorPicker.click());

    textColorPicker.addEventListener('input', (e) => {
        setManualColor('color', e.target.value);
        document.getElementById('text-color-indicator').style.backgroundColor = e.target.value;
    });

    fillColorPicker.addEventListener('input', (e) => {
        setManualColor('bg', e.target.value);
        document.getElementById('fill-color-indicator').style.backgroundColor = e.target.value;
    });

    // 6. Sidebar Toggle / Close
    const sidebar = document.getElementById('formatting-sidebar');
    document.getElementById('btn-cond-formatting').addEventListener('click', () => {
        sidebar.classList.toggle('open');
        if (sidebar.classList.contains('open')) {
            showRulesListView();
        }
    });

    document.getElementById('sidebar-close').addEventListener('click', () => {
        sidebar.classList.remove('open');
    });

    // 7. Sidebar Actions
    document.getElementById('btn-add-rule-trigger').addEventListener('click', () => {
        showRuleEditorView(null);
    });

    document.getElementById('btn-cancel-rule').addEventListener('click', () => {
        showRulesListView();
    });

    document.getElementById('btn-delete-rule').addEventListener('click', () => {
        if (editingRuleId !== null) {
            deleteRule(editingRuleId);
            showRulesListView();
        }
    });

    const ruleForm = document.getElementById('rule-editor-form');
    ruleForm.addEventListener('input', updateRulePreview);
    document.getElementById('rule-type').addEventListener('change', () => {
        toggleValueInputs();
        updateRulePreview();
    });

    const styleToggles = ['bold', 'italic', 'underline', 'strikethrough'];
    styleToggles.forEach(style => {
        const btn = document.getElementById(`style-${style}`);
        btn.addEventListener('click', () => {
            btn.classList.toggle('active');
            updateRulePreview();
        });
    });
    
    document.getElementById('style-text-color').addEventListener('input', updateRulePreview);
    document.getElementById('style-fill-color').addEventListener('input', updateRulePreview);

    ruleForm.addEventListener('submit', (e) => {
        e.preventDefault();
        saveRuleFromForm();
    });

    // 8. Toggle Chart Button
    const chartCard = document.getElementById('floating-chart-card');
    document.getElementById('btn-toggle-chart').addEventListener('click', () => {
        chartCard.classList.toggle('hidden');
    });
    document.getElementById('btn-close-chart').addEventListener('click', () => {
        chartCard.classList.add('hidden');
    });

    // 9. Static Tab Footer switching
    document.querySelector('.sheets-tabs').addEventListener('click', (e) => {
        const tabEl = e.target.closest('.tab');
        if (tabEl) {
            const sheetName = tabEl.getAttribute('data-name');
            if (sheetName) switchSheet(sheetName);
        }
    });
}

// Switch spreadsheet active worksheet tabs
function switchSheet(sheetName) {
    if (sheet.currentWorksheet === sheetName) return;
    
    sheet.currentWorksheet = sheetName;
    
    // Toggle active tab visual layout
    document.querySelectorAll('.sheets-tabs .tab').forEach(tab => {
        const name = tab.getAttribute('data-name');
        tab.classList.toggle('active', name === sheetName);
    });

    // Toggle chart card display: only show on Portfolio tab
    const chartCard = document.getElementById('floating-chart-card');
    if (sheetName === 'Portfolio') {
        chartCard.classList.remove('hidden');
    } else {
        chartCard.classList.add('hidden');
    }

    // Reset selected cell to A1 on switch to avoid index conflicts
    selectedCell = 'A1';
    selectionStart = { col: 0, row: 0 };
    selectionEnd = { col: 0, row: 0 };

    updateAllCellsDOM();
    updateSelectionVisuals();
    updateFormulaBar();
    updateSummaryMetrics();
    renderRulesList();
}

// Dynamically render tabs in footer
function renderTabsUI() {
    const tabsContainer = document.querySelector('.sheets-tabs');
    tabsContainer.innerHTML = '';
    
    Object.keys(sheet.worksheets).forEach(name => {
        const tab = document.createElement('div');
        tab.className = `tab ${sheet.currentWorksheet === name ? 'active' : ''}`;
        tab.setAttribute('data-name', name);
        tab.innerHTML = `<span>${name}</span>`;
        tabsContainer.appendChild(tab);
    });
}

// Open Inline Cell Editor
function enterEditMode(cellEl, initialChar = '') {
    if (editingCellEl) return;
    
    const address = cellEl.getAttribute('data-address');
    const cell = sheet.getCell(address);
    
    editingCellEl = cellEl;
    cellEl.classList.add('editing');
    
    const dropdownOptions = getDropdownOptions(address);

    if (dropdownOptions) {
        // Dropdown selection input
        const select = document.createElement('select');
        select.className = 'cell-dropdown-editor';
        
        dropdownOptions.forEach(opt => {
            const option = document.createElement('option');
            option.value = opt;
            option.textContent = opt;
            if (opt.toLowerCase() === String(cell.raw).trim().toLowerCase()) {
                option.selected = true;
            }
            select.appendChild(option);
        });

        cellEl.innerHTML = '';
        cellEl.appendChild(select);
        select.focus();

        const saveDropdownChanges = () => {
            const val = select.value;
            cellEl.classList.remove('editing');
            editingCellEl = null;
            
            sheet.setCell(address, val);
            updateAllCellsDOM();
            updateSummaryMetrics();
            updateFormulaBar();
        };

        select.addEventListener('change', () => {
            saveDropdownChanges();
            document.getElementById('sheet-scroller').focus();
        });

        select.addEventListener('blur', () => {
            if (editingCellEl === cellEl) {
                saveDropdownChanges();
            }
        });

        select.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === 'Tab') {
                saveDropdownChanges();
                e.preventDefault();
                document.getElementById('sheet-scroller').focus();
            } else if (e.key === 'Escape') {
                cellEl.classList.remove('editing');
                editingCellEl = null;
                updateCellDOM(address);
                e.preventDefault();
                document.getElementById('sheet-scroller').focus();
            }
        });
    } else {
        // Standard text input editor
        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'cell-editor';
        input.value = initialChar ? initialChar : cell.raw;
        cellEl.innerHTML = '';
        cellEl.appendChild(input);
        input.focus();
        
        if (!initialChar) {
            input.select();
        }

        const saveChanges = () => {
            const val = input.value;
            cellEl.classList.remove('editing');
            editingCellEl = null;
            
            sheet.setCell(address, val);
            updateAllCellsDOM();
            updateSummaryMetrics();
            updateFormulaBar();
        };

        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                saveChanges();
                e.preventDefault();
                const addr = SheetEngine.parseAddress(address);
                if (addr && addr.row < ROWS_COUNT - 1) {
                    const nextAddress = SheetEngine.toAddress(addr.col, addr.row + 1);
                    selectCellByAddress(nextAddress);
                }
            } else if (e.key === 'Tab') {
                saveChanges();
                e.preventDefault();
                const addr = SheetEngine.parseAddress(address);
                if (addr && addr.col < COLS_COUNT - 1) {
                    const nextAddress = SheetEngine.toAddress(addr.col + 1, addr.row);
                    selectCellByAddress(nextAddress);
                }
            } else if (e.key === 'Escape') {
                cellEl.classList.remove('editing');
                editingCellEl = null;
                updateCellDOM(address);
                e.preventDefault();
                document.getElementById('sheet-scroller').focus();
            }
        });

        input.addEventListener('blur', () => {
            if (editingCellEl === cellEl) {
                saveChanges();
            }
        });
    }
}

// Select cell programmatically
function selectCellByAddress(address) {
    const addr = SheetEngine.parseAddress(address);
    if (!addr) return;
    selectionStart = { col: addr.col, row: addr.row };
    selectionEnd = { col: addr.col, row: addr.row };
    selectedCell = address;
    
    updateSelectionVisuals();
    updateFormulaBar();
    updateToolbarState();
    updateSummaryMetrics();
    document.getElementById('sheet-scroller').focus();
}

// Update highlighting of selected cells
function updateSelectionVisuals() {
    const startCol = Math.min(selectionStart.col, selectionEnd.col);
    const endCol = Math.max(selectionStart.col, selectionEnd.col);
    const startRow = Math.min(selectionStart.row, selectionEnd.row);
    const endRow = Math.max(selectionStart.row, selectionEnd.row);
    
    const cells = document.querySelectorAll('.grid-cell');
    cells.forEach(cellEl => {
        const c = parseInt(cellEl.getAttribute('data-col'), 10);
        const r = parseInt(cellEl.getAttribute('data-row'), 10);
        
        const inColRange = c >= startCol && c <= endCol;
        const inRowRange = r >= startRow && r <= endRow;
        
        if (inColRange && inRowRange) {
            cellEl.classList.add('selected-range');
        } else {
            cellEl.classList.remove('selected-range');
        }
        
        if (c === selectionStart.col && r === selectionStart.row) {
            cellEl.classList.add('selected');
        } else {
            cellEl.classList.remove('selected');
        }
    });
}

// Update text inside the formula bar
function updateFormulaBar() {
    const addressBox = document.getElementById('cell-address-box');
    const formulaInput = document.getElementById('formula-input');
    
    const rangeText = getSelectedRangeString();
    addressBox.textContent = rangeText.includes(':') ? rangeText.split(':')[0] : rangeText;
    
    const cell = sheet.getCell(selectedCell);
    formulaInput.value = cell.raw;
}

// Read current active cells & apply/toggle visual styles from Toolbar
function toggleManualStyle(styleKey) {
    const startCol = Math.min(selectionStart.col, selectionEnd.col);
    const endCol = Math.max(selectionStart.col, selectionEnd.col);
    const startRow = Math.min(selectionStart.row, selectionEnd.row);
    const endRow = Math.max(selectionStart.row, selectionEnd.row);

    const activeStyle = cellStyles[`${sheet.currentWorksheet}!${selectedCell}`] || {};
    const toggleValue = !activeStyle[styleKey];

    for (let r = startRow; r <= endRow; r++) {
        for (let c = startCol; c <= endCol; c++) {
            const addr = SheetEngine.toAddress(c, r);
            const styleKeyName = `${sheet.currentWorksheet}!${addr}`;
            if (!cellStyles[styleKeyName]) {
                cellStyles[styleKeyName] = {};
            }
            cellStyles[styleKeyName][styleKey] = toggleValue;
            updateCellDOM(addr);
        }
    }
    updateToolbarState();
}

function setManualAlignment(alignValue) {
    const startCol = Math.min(selectionStart.col, selectionEnd.col);
    const endCol = Math.max(selectionStart.col, selectionEnd.col);
    const startRow = Math.min(selectionStart.row, selectionEnd.row);
    const endRow = Math.max(selectionStart.row, selectionEnd.row);

    for (let r = startRow; r <= endRow; r++) {
        for (let c = startCol; c <= endCol; c++) {
            const addr = SheetEngine.toAddress(c, r);
            const styleKeyName = `${sheet.currentWorksheet}!${addr}`;
            if (!cellStyles[styleKeyName]) {
                cellStyles[styleKeyName] = {};
            }
            cellStyles[styleKeyName].align = alignValue;
            updateCellDOM(addr);
        }
    }
    updateToolbarState();
}

function setManualColor(colorKey, hexValue) {
    const startCol = Math.min(selectionStart.col, selectionEnd.col);
    const endCol = Math.max(selectionStart.col, selectionEnd.col);
    const startRow = Math.min(selectionStart.row, selectionEnd.row);
    const endRow = Math.max(selectionStart.row, selectionEnd.row);

    for (let r = startRow; r <= endRow; r++) {
        for (let c = startCol; c <= endCol; c++) {
            const addr = SheetEngine.toAddress(c, r);
            const styleKeyName = `${sheet.currentWorksheet}!${addr}`;
            if (!cellStyles[styleKeyName]) {
                cellStyles[styleKeyName] = {};
            }
            cellStyles[styleKeyName][colorKey] = hexValue;
            updateCellDOM(addr);
        }
    }
}

// Clear values in selected cell range
function clearSelectedRange() {
    const startCol = Math.min(selectionStart.col, selectionEnd.col);
    const endCol = Math.max(selectionStart.col, selectionEnd.col);
    const startRow = Math.min(selectionStart.row, selectionEnd.row);
    const endRow = Math.max(selectionStart.row, selectionEnd.row);

    for (let r = startRow; r <= endRow; r++) {
        for (let c = startCol; c <= endCol; c++) {
            const addr = SheetEngine.toAddress(c, r);
            sheet.clearCell(addr);
        }
    }
    updateAllCellsDOM();
    updateFormulaBar();
    updateSummaryMetrics();
}

// Sync formatting buttons state with active cell
function updateToolbarState() {
    const style = cellStyles[`${sheet.currentWorksheet}!${selectedCell}`] || {};
    
    document.getElementById('btn-bold').classList.toggle('active', !!style.bold);
    document.getElementById('btn-italic').classList.toggle('active', !!style.italic);
    document.getElementById('btn-underline').classList.toggle('active', !!style.underline);
    document.getElementById('btn-strikethrough').classList.toggle('active', !!style.strikethrough);
    
    const align = style.align || 'left';
    document.getElementById('btn-align-left').classList.toggle('active-align', align === 'left');
    document.getElementById('btn-align-center').classList.toggle('active-align', align === 'center');
    document.getElementById('btn-align-right').classList.toggle('active-align', align === 'right');

    document.getElementById('text-color-indicator').style.backgroundColor = style.color || '#000000';
    document.getElementById('fill-color-indicator').style.backgroundColor = style.bg || '#ffffff';
}

// Return formatted string range representation (e.g. "B2" or "B2:D6")
function getSelectedRangeString() {
    const start = SheetEngine.toAddress(selectionStart.col, selectionStart.row);
    if (selectionStart.col === selectionEnd.col && selectionStart.row === selectionEnd.row) {
        return start;
    }
    const end = SheetEngine.toAddress(selectionEnd.col, selectionEnd.row);
    return `${start}:${end}`;
}

// Bottom summary stats (SUM, AVERAGE, MIN, MAX, COUNT)
function updateSummaryMetrics() {
    const rangeStr = getSelectedRangeString();
    const addresses = SheetEngine.getAddressesInRange(rangeStr);
    
    let sum = 0;
    let count = 0;
    let numCount = 0;
    let min = Infinity;
    let max = -Infinity;
    
    addresses.forEach(addr => {
        const val = sheet.getCell(addr).value;
        if (val !== '' && val !== null && val !== undefined) {
            count++;
            const num = Number(val);
            if (!isNaN(num)) {
                sum += num;
                numCount++;
                if (num < min) min = num;
                if (num > max) max = num;
            }
        }
    });

    if (numCount > 0) {
        document.getElementById('metric-sum').textContent = `SUM: ${Math.round(sum * 100) / 100}`;
        document.getElementById('metric-avg').textContent = `AVERAGE: ${Math.round((sum / numCount) * 100) / 100}`;
        document.getElementById('metric-min').textContent = `MIN: ${min}`;
        document.getElementById('metric-max').textContent = `MAX: ${max}`;
    } else {
        document.getElementById('metric-sum').textContent = 'SUM: 0';
        document.getElementById('metric-avg').textContent = 'AVERAGE: 0';
        document.getElementById('metric-min').textContent = 'MIN: -';
        document.getElementById('metric-max').textContent = 'MAX: -';
    }
    document.getElementById('metric-count').textContent = `COUNT: ${count}`;
}

// --- CONDITIONAL FORMATTING ENGINE LOGIC ---

// Find matching rule style for cell
function getConditionalStyle(address) {
    const cell = sheet.getCell(address);
    const value = cell.value;
    const activeRules = getActiveRules();

    for (const rule of activeRules) {
        if (SheetEngine.isAddressInRange(address, rule.range)) {
            if (evaluateCondition(value, rule)) {
                return rule.style;
            }
        }
    }
    return null;
}

// Condition Evaluator
function evaluateCondition(value, rule) {
    const type = rule.type;
    const val1 = rule.val1;
    const val2 = rule.val2;

    if (type === 'IS_EMPTY') {
        return value === '' || value === null || value === undefined;
    }
    if (type === 'IS_NOT_EMPTY') {
        return value !== '' && value !== null && value !== undefined;
    }

    const strVal = String(value).toLowerCase();
    const strVal1 = String(val1).toLowerCase();
    const strVal2 = String(val2).toLowerCase();

    if (type === 'TEXT_CONTAINS') return strVal.includes(strVal1);
    if (type === 'TEXT_NOT_CONTAINS') return !strVal.includes(strVal1);
    if (type === 'TEXT_STARTS') return strVal.startsWith(strVal1);
    if (type === 'TEXT_ENDS') return strVal.endsWith(strVal1);
    if (type === 'TEXT_EQUAL') return strVal === strVal1;

    // Numerical checks
    const numVal = Number(value);
    if (isNaN(numVal) || value === '') return false;

    const parseRuleNum = (v) => {
        if (typeof v === 'string' && v.trim().startsWith('=')) {
            const evaluated = sheet.evaluateFormula(v.trim().substring(1), (addr) => sheet.getCell(addr).value);
            return Number(evaluated);
        }
        return Number(v);
    };

    const num1 = parseRuleNum(val1);
    const num2 = parseRuleNum(val2);

    if (isNaN(num1)) return false;

    switch (type) {
        case 'NUMBER_GREATER': return numVal > num1;
        case 'NUMBER_GREATER_EQUAL': return numVal >= num1;
        case 'NUMBER_LESS': return numVal < num1;
        case 'NUMBER_LESS_EQUAL': return numVal <= num1;
        case 'NUMBER_EQUAL': return numVal === num1;
        case 'NUMBER_NOT_EQUAL': return numVal !== num1;
        case 'NUMBER_BETWEEN':
            if (isNaN(num2)) return false;
            return numVal >= num1 && numVal <= num2;
        case 'NUMBER_NOT_BETWEEN':
            if (isNaN(num2)) return false;
            return numVal < num1 || numVal > num2;
        default:
            return false;
    }
}

// Get pretty-printed product metadata as JSON for tooltips
function getProductMetadataJson(productId) {
    const metaSheet = sheet.worksheets['Metadata'];
    if (!metaSheet) return null;
    
    for (let r = 1; r <= 15; r++) {
        const idAddr = SheetEngine.toAddress(0, r);
        const cell = metaSheet[idAddr];
        if (cell && cell.value === productId) {
            const chip = metaSheet[SheetEngine.toAddress(1, r)]?.value || '';
            const mem = metaSheet[SheetEngine.toAddress(2, r)]?.value || '';
            const tops = metaSheet[SheetEngine.toAddress(3, r)]?.value || '';
            const cooling = metaSheet[SheetEngine.toAddress(4, r)]?.value || '';
            
            return {
                chipset: chip,
                memory: mem,
                performance: tops + ' TOPS',
                cooling: cooling
            };
        }
    }
    return null;
}

// Update single cell rendering in HTML Grid
function updateCellDOM(address) {
    const cellEl = document.querySelector(`.grid-cell[data-address="${address}"]`);
    if (!cellEl) return;
    if (cellEl.classList.contains('editing')) return;

    const cell = sheet.getCell(address);
    const addr = SheetEngine.parseAddress(address);
    let displayValue = cell.value;
    
    // --- VALUE FORMATTERS ---
    if (sheet.currentWorksheet === 'Portfolio') {
        // Format Currency: Cost (E), Retail (F), Total Val (G), Profit (H)
        const isCostOrRetail = (addr.col === 4 || addr.col === 5 || addr.col === 6 || addr.col === 7);
        if (addr.row >= 1 && isCostOrRetail && !isNaN(Number(cell.value)) && cell.value !== '') {
            displayValue = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(Number(cell.value));
        }
    }
    
    cellEl.textContent = displayValue;

    // Reset styles
    cellEl.style.fontWeight = '';
    cellEl.style.fontStyle = '';
    cellEl.style.textDecoration = '';
    cellEl.style.color = '';
    cellEl.style.backgroundColor = '';

    const styleKey = `${sheet.currentWorksheet}!${address}`;
    const style = cellStyles[styleKey] || {};
    
    // Align numbers to right, text to left, unless manual specified
    if (style.align) {
        cellEl.className = `grid-cell align-${style.align}`;
    } else {
        const isNum = cell.value !== '' && !isNaN(cell.value);
        cellEl.className = `grid-cell align-${isNum ? 'right' : 'left'}`;
    }

    // Apply caret indicator class for dropdown cells
    const dropdownOptions = getDropdownOptions(address);
    if (dropdownOptions) {
        cellEl.classList.add('has-dropdown');
    } else {
        cellEl.classList.remove('has-dropdown');
    }

    // Router cell link class and tooltip data-attribute
    if (displayValue === '👉 View Metadata' || displayValue === '👈 Back to Portfolio') {
        cellEl.classList.add('cell-link');
        cellEl.style.color = '#1a73e8';
        cellEl.style.textDecoration = 'underline';
        cellEl.style.cursor = 'pointer';
        
        if (displayValue === '👉 View Metadata') {
            const rowIdAddr = SheetEngine.toAddress(0, addr.row); // Column A is index 0
            const productId = sheet.getCell(rowIdAddr).value;
            const meta = getProductMetadataJson(productId);
            if (meta) {
                cellEl.setAttribute('data-tooltip-json', JSON.stringify(meta, null, 4));
            } else {
                cellEl.removeAttribute('data-tooltip-json');
            }
        } else {
            cellEl.removeAttribute('data-tooltip-json');
        }
    } else {
        cellEl.removeAttribute('data-tooltip-json');
    }

    // Highlight selected cells
    const c = parseInt(cellEl.getAttribute('data-col'), 10);
    const r = parseInt(cellEl.getAttribute('data-row'), 10);
    const startCol = Math.min(selectionStart.col, selectionEnd.col);
    const endCol = Math.max(selectionStart.col, selectionEnd.col);
    const startRow = Math.min(selectionStart.row, selectionEnd.row);
    const endRow = Math.max(selectionStart.row, selectionEnd.row);

    if (c >= startCol && c <= endCol && r >= startRow && r <= endRow) {
        cellEl.classList.add('selected-range');
    } else {
        cellEl.classList.remove('selected-range');
    }

    if (c === selectionStart.col && r === selectionStart.row) {
        cellEl.classList.add('selected');
    } else {
        cellEl.classList.remove('selected');
    }

    // Apply Styles (Conditional Formatting overrides manual styling)
    const condStyle = getConditionalStyle(address);
    const activeStyle = condStyle || style;

    if (activeStyle.bold) cellEl.style.fontWeight = 'bold';
    if (activeStyle.italic) cellEl.style.fontStyle = 'italic';

    let textDec = [];
    if (activeStyle.underline) textDec.push('underline');
    if (activeStyle.strikethrough) textDec.push('line-through');
    if (textDec.length > 0) cellEl.style.textDecoration = textDec.join(' ');

    if (activeStyle.color) cellEl.style.color = activeStyle.color;
    if (activeStyle.bg) cellEl.style.backgroundColor = activeStyle.bg;
}

// Update all grid cells in view & trigger chart updates
function updateAllCellsDOM() {
    for (let r = 0; r < sheet.rows; r++) {
        for (let c = 0; c < sheet.cols; c++) {
            updateCellDOM(SheetEngine.toAddress(c, r));
        }
    }
    updateChart();
}

// --- CHART INTEGRATION ---

// Initialize Chart.js Bar Chart
function initChart() {
    const canvas = document.getElementById('efficiency-chart');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    myChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['Apple Silicon', 'Nvidia', 'Radeon'],
            datasets: [{
                label: 'Total Value ($)',
                data: [0, 0, 0],
                backgroundColor: [
                    'rgba(244, 180, 0, 0.8)',  // yellow Apple
                    'rgba(15, 157, 88, 0.8)',  // green Nvidia
                    'rgba(26, 115, 232, 0.8)'   // blue Radeon
                ],
                borderColor: [
                    'rgba(244, 180, 0, 1)',
                    'rgba(15, 157, 88, 1)',
                    'rgba(26, 115, 232, 1)'
                ],
                borderWidth: 1.5,
                borderRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                title: {
                    display: true,
                    text: 'Inventory Value ($) by Product Category',
                    font: {
                        family: 'Inter',
                        size: 11,
                        weight: '600'
                    },
                    color: '#71717a'
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return ` $${new Intl.NumberFormat().format(context.parsed.y)}`;
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: {
                        color: 'rgba(0, 0, 0, 0.05)'
                    },
                    ticks: {
                        font: {
                            family: 'Inter',
                            size: 10
                        }
                    }
                },
                x: {
                    grid: {
                        display: false
                    },
                    ticks: {
                        font: {
                            family: 'Inter',
                            size: 10,
                            weight: '500'
                        }
                    }
                }
            }
        }
    });
}

// Update the chart data live by aggregating inventory values from Column G by Column C (Category)
function updateChart() {
    if (!myChart || sheet.currentWorksheet !== 'Portfolio') return;
    
    let appleSum = 0;
    let nvidiaSum = 0;
    let radeonSum = 0;

    // Loop through products A2:A16 (index 1 to 15 in rows)
    for (let r = 1; r <= 15; r++) {
        const catAddr = SheetEngine.toAddress(2, r); // Column C is index 2
        const valAddr = SheetEngine.toAddress(6, r); // Column G is index 6
        
        const cat = String(sheet.getCell(catAddr).value).trim();
        const val = Number(sheet.getCell(valAddr).value);
        
        if (!isNaN(val)) {
            if (cat === 'Apple Silicon') appleSum += val;
            else if (cat === 'Nvidia') nvidiaSum += val;
            else if (cat === 'Radeon') radeonSum += val;
        }
    }

    myChart.data.datasets[0].data = [appleSum, nvidiaSum, radeonSum];
    myChart.update();
}

// Make the chart card draggable
function setupChartDragging() {
    const chartCard = document.getElementById('floating-chart-card');
    const chartHeader = chartCard.querySelector('.chart-header');
    
    let isMouseDown = false;
    let offset = [0, 0];

    chartHeader.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        isMouseDown = true;
        offset = [
            chartCard.offsetLeft - e.clientX,
            chartCard.offsetTop - e.clientY
        ];
        chartHeader.style.cursor = 'grabbing';
    }, true);

    document.addEventListener('mouseup', () => {
        if (isMouseDown) {
            isMouseDown = false;
            chartHeader.style.cursor = 'grab';
        }
    }, true);

    document.addEventListener('mousemove', (event) => {
        if (isMouseDown) {
            chartCard.style.left = (event.clientX + offset[0]) + 'px';
            chartCard.style.top  = (event.clientY + offset[1]) + 'px';
        }
    }, true);
}

// --- SIDEBAR NAVIGATION ---

function showRulesListView() {
    document.getElementById('rules-list-view').classList.add('active');
    document.getElementById('rule-editor-view').classList.remove('active');
    renderRulesList();
}

function showRuleEditorView(ruleId) {
    editingRuleId = ruleId;
    
    document.getElementById('rules-list-view').classList.remove('active');
    document.getElementById('rule-editor-view').classList.add('active');

    const deleteSection = document.getElementById('editor-delete-section');

    if (ruleId === null) {
        // Creating New Rule
        deleteSection.style.display = 'none';
        
        document.getElementById('rule-range').value = getSelectedRangeString();
        document.getElementById('rule-type').value = 'NUMBER_GREATER_EQUAL';
        document.getElementById('rule-val-1').value = '100';
        document.getElementById('rule-val-2').value = '';
        
        document.getElementById('style-bold').classList.add('active');
        document.getElementById('style-italic').classList.remove('active');
        document.getElementById('style-underline').classList.remove('active');
        document.getElementById('style-strikethrough').classList.remove('active');
        
        document.getElementById('style-text-color').value = '#137333';
        document.getElementById('style-fill-color').value = '#e6f4ea';
    } else {
        // Editing existing rule
        deleteSection.style.display = 'block';
        const activeRules = getActiveRules();
        const rule = activeRules.find(r => r.id === ruleId);
        if (!rule) return;

        document.getElementById('rule-range').value = rule.range;
        document.getElementById('rule-type').value = rule.type;
        document.getElementById('rule-val-1').value = rule.val1;
        document.getElementById('rule-val-2').value = rule.val2 || '';

        document.getElementById('style-bold').classList.toggle('active', !!rule.style.bold);
        document.getElementById('style-italic').classList.toggle('active', !!rule.style.italic);
        document.getElementById('style-underline').classList.toggle('active', !!rule.style.underline);
        document.getElementById('style-strikethrough').classList.toggle('active', !!rule.style.strikethrough);

        document.getElementById('style-text-color').value = rule.style.color || '#000000';
        document.getElementById('style-fill-color').value = rule.style.bg || '#ffffff';
    }

    toggleValueInputs();
    updateRulePreview();
}

// Toggle input field numbers based on condition type selection
function toggleValueInputs() {
    const type = document.getElementById('rule-type').value;
    const val1Group = document.getElementById('rule-val-1-group');
    const val2Group = document.getElementById('rule-val-2-group');
    const val1Label = document.getElementById('rule-val-1-label');

    if (type === 'IS_EMPTY' || type === 'IS_NOT_EMPTY') {
        val1Group.classList.add('hidden');
        val2Group.classList.add('hidden');
        document.getElementById('rule-val-1').required = false;
        document.getElementById('rule-val-2').required = false;
    } else if (type === 'NUMBER_BETWEEN' || type === 'NUMBER_NOT_BETWEEN') {
        val1Group.classList.remove('hidden');
        val2Group.classList.remove('hidden');
        val1Label.textContent = 'Minimum value';
        document.getElementById('rule-val-1').required = true;
        document.getElementById('rule-val-2').required = true;
    } else {
        val1Group.classList.remove('hidden');
        val2Group.classList.add('hidden');
        val1Label.textContent = 'Value or formula';
        document.getElementById('rule-val-1').required = true;
        document.getElementById('rule-val-2').required = false;
    }
}

// Style updates in Rule Form Preview Panel
function updateRulePreview() {
    const preview = document.getElementById('rule-preview-box');
    
    const bold = document.getElementById('style-bold').classList.contains('active');
    const italic = document.getElementById('style-italic').classList.contains('active');
    const underline = document.getElementById('style-underline').classList.contains('active');
    const strikethrough = document.getElementById('style-strikethrough').classList.contains('active');
    
    const textColor = document.getElementById('style-text-color').value;
    const fillColor = document.getElementById('style-fill-color').value;

    preview.style.fontWeight = bold ? 'bold' : '';
    preview.style.fontStyle = italic ? 'italic' : '';
    
    let textDec = [];
    if (underline) textDec.push('underline');
    if (strikethrough) textDec.push('line-through');
    preview.style.textDecoration = textDec.join(' ');

    preview.style.color = textColor;
    preview.style.backgroundColor = fillColor;
}

// Render Rule list items in sidebar
function renderRulesList() {
    const list = document.getElementById('rules-list');
    list.innerHTML = '';
    
    const activeRules = getActiveRules();

    if (activeRules.length === 0) {
        list.innerHTML = '<div class="no-rules-message" style="color: var(--text-secondary); text-align: center; padding: 20px; font-size: 13px;">No formatting rules. Click below to add one.</div>';
        return;
    }

    activeRules.forEach(rule => {
        const card = document.createElement('div');
        card.className = 'rule-card';
        
        let condDesc = '';
        const typeLabels = {
            'IS_EMPTY': 'is empty',
            'IS_NOT_EMPTY': 'is not empty',
            'TEXT_CONTAINS': 'contains',
            'TEXT_NOT_CONTAINS': 'does not contain',
            'TEXT_STARTS': 'starts with',
            'TEXT_ENDS': 'ends with',
            'TEXT_EQUAL': 'is exactly',
            'NUMBER_GREATER': '>',
            'NUMBER_GREATER_EQUAL': '>=',
            'NUMBER_LESS': '<',
            'NUMBER_LESS_EQUAL': '<=',
            'NUMBER_EQUAL': '=',
            'NUMBER_NOT_EQUAL': '!=',
            'NUMBER_BETWEEN': 'is between',
            'NUMBER_NOT_BETWEEN': 'is not between'
        };

        const label = typeLabels[rule.type] || rule.type;
        if (rule.type === 'IS_EMPTY' || rule.type === 'IS_NOT_EMPTY') {
            condDesc = `Cell ${label}`;
        } else if (rule.type === 'NUMBER_BETWEEN' || rule.type === 'NUMBER_NOT_BETWEEN') {
            condDesc = `Cell ${label} ${rule.val1} and ${rule.val2}`;
        } else {
            condDesc = `Cell ${label} "${rule.val1}"`;
        }

        card.innerHTML = `
            <div class="rule-card-header">
                <span class="rule-card-range">${rule.range}</span>
                <button class="rule-card-delete" data-id="${rule.id}"><i class="fa-solid fa-trash-can"></i></button>
            </div>
            <div class="rule-card-description">${condDesc}</div>
            <div class="rule-card-preview" id="preview-${rule.id}">AaBbCc123</div>
        `;

        const cardPreview = card.querySelector(`#preview-${rule.id}`);
        if (rule.style.bold) cardPreview.style.fontWeight = 'bold';
        if (rule.style.italic) cardPreview.style.fontStyle = 'italic';
        
        let textDec = [];
        if (rule.style.underline) textDec.push('underline');
        if (rule.style.strikethrough) textDec.push('line-through');
        if (textDec.length > 0) cardPreview.style.textDecoration = textDec.join(' ');
        
        cardPreview.style.color = rule.style.color || '#000000';
        cardPreview.style.backgroundColor = rule.style.bg || '#ffffff';

        card.addEventListener('click', (e) => {
            if (e.target.closest('.rule-card-delete')) return;
            showRuleEditorView(rule.id);
        });

        card.querySelector('.rule-card-delete').addEventListener('click', () => {
            deleteRule(rule.id);
        });

        list.appendChild(card);
    });
}

// Delete formatting rule
function deleteRule(ruleId) {
    const activeRules = getActiveRules();
    rulesMap[sheet.currentWorksheet] = activeRules.filter(r => r.id !== ruleId);
    updateAllCellsDOM();
    renderRulesList();
    showRulesListView();
}

// Form submit save action
function saveRuleFromForm() {
    const rangeInput = document.getElementById('rule-range').value.toUpperCase().trim();
    
    // Validation
    const parsedRange = SheetEngine.parseRange(rangeInput);
    if (!parsedRange) {
        alert('Invalid range format! Use coordinates like "C2", "E2:E5" or "A1:J10".');
        return;
    }

    const type = document.getElementById('rule-type').value;
    const val1 = document.getElementById('rule-val-1').value.trim();
    const val2 = document.getElementById('rule-val-2').value.trim();

    const bold = document.getElementById('style-bold').classList.contains('active');
    const italic = document.getElementById('style-italic').classList.contains('active');
    const underline = document.getElementById('style-underline').classList.contains('active');
    const strikethrough = document.getElementById('style-strikethrough').classList.contains('active');
    
    const color = document.getElementById('style-text-color').value;
    const bg = document.getElementById('style-fill-color').value;

    const ruleStyle = { bold, italic, underline, strikethrough, color, bg };
    const activeRules = getActiveRules();

    if (editingRuleId === null) {
        // Add new
        const newRule = {
            id: 'rule_' + Date.now(),
            range: rangeInput,
            type,
            val1,
            val2,
            style: ruleStyle
        };
        activeRules.push(newRule);
    } else {
        // Edit existing
        const idx = activeRules.findIndex(r => r.id === editingRuleId);
        if (idx !== -1) {
            activeRules[idx].range = rangeInput;
            activeRules[idx].type = type;
            activeRules[idx].val1 = val1;
            activeRules[idx].val2 = val2;
            activeRules[idx].style = ruleStyle;
        }
    }

    updateAllCellsDOM();
    showRulesListView();
}
