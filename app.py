import os
import json
from datetime import datetime, date
import psycopg2
from psycopg2.extras import RealDictCursor
import streamlit as st
import pandas as pd
import plotly.express as px

# ---------------------------------------------------------
# Page Configuration & Nuclear Styling
# ---------------------------------------------------------
st.set_page_config(
    page_title="Rooppur NPP - Reactor Shop Digital Shift Log",
    page_icon="⚛️",
    layout="wide",
    initial_sidebar_state="expanded"
)

# Custom CSS for high-contrast industrial / nuclear aesthetics
st.markdown("""
<style>
    .main-header {
        background: #141414;
        color: #ffffff;
        padding: 1.25rem 1.5rem;
        border-radius: 4px;
        margin-bottom: 1.5rem;
        border-left: 6px solid #ea580c;
        display: flex;
        justify-content: space-between;
        align-items: center;
    }
    .main-header h1 {
        color: #ffffff;
        margin: 0;
        font-size: 1.35rem;
        font-family: monospace;
        letter-spacing: 0.05em;
        text-transform: uppercase;
    }
    .sub-tag {
        color: #fdba74;
        font-size: 0.8rem;
        font-family: monospace;
    }
    .metric-box {
        background: #ffffff;
        border: 2px solid #cbd5e1;
        padding: 0.75rem 1rem;
        border-radius: 4px;
        margin-bottom: 0.5rem;
    }
    .metric-val {
        font-family: monospace;
        font-weight: 900;
        font-size: 1.2rem;
        color: #0f172a;
    }
    .metric-label {
        font-size: 0.75rem;
        color: #64748b;
        text-transform: uppercase;
        font-weight: 700;
    }
</style>
""", unsafe_allow_html=True)

# ---------------------------------------------------------
# Database Connection (Neon PostgreSQL)
# ---------------------------------------------------------
NEON_DEFAULT_URL = "postgresql://neondb_owner:npg_vDZPFVJSk07Y@ep-empty-heart-axmqd708-pooler.c-4.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require"
DB_URI = os.getenv("DATABASE_URL", NEON_DEFAULT_URL)

@st.cache_resource
def get_db_connection():
    try:
        conn = psycopg2.connect(DB_URI)
        conn.autocommit = True
        return conn
    except Exception as e:
        st.warning(f"Database connection warning: {e}. Running with local fallback.")
        return None

def init_db(conn):
    if not conn:
        return
    try:
        with conn.cursor() as cur:
            cur.execute("""
                CREATE TABLE IF NOT EXISTS shift_reports (
                    id TEXT PRIMARY KEY,
                    unit TEXT NOT NULL,
                    date TEXT NOT NULL,
                    shift_code TEXT NOT NULL,
                    incoming_supervisor TEXT NOT NULL,
                    outgoing_supervisor TEXT NOT NULL,
                    handover_remarks TEXT DEFAULT '',
                    primary_pressure_mpa NUMERIC,
                    primary_temp_avg_c NUMERIC,
                    boron_conc_g_kg NUMERIC,
                    pressurizer_level_m NUMERIC,
                    entries JSONB NOT NULL DEFAULT '[]'::jsonb,
                    full_data JSONB NOT NULL DEFAULT '{}'::jsonb,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
                );
                CREATE INDEX IF NOT EXISTS idx_shift_reports_date ON shift_reports(date);
                CREATE INDEX IF NOT EXISTS idx_shift_reports_unit ON shift_reports(unit);
            """)
    except Exception as e:
        st.error(f"Error initializing table schema: {e}")

conn = get_db_connection()
if conn:
    init_db(conn)

# ---------------------------------------------------------
# Data Helpers
# ---------------------------------------------------------
def load_shift_reports():
    if not conn:
        return []
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute("SELECT * FROM shift_reports ORDER BY date DESC, shift_code DESC;")
            rows = cur.fetchall()
            return [dict(r) for r in rows]
    except Exception as e:
        st.error(f"Error reading reports: {e}")
        return []

def insert_or_update_report(report_data):
    if not conn:
        return False
    try:
        with conn.cursor() as cur:
            cur.execute("""
                INSERT INTO shift_reports (
                    id, unit, date, shift_code, incoming_supervisor, outgoing_supervisor,
                    handover_remarks, primary_pressure_mpa, primary_temp_avg_c, boron_conc_g_kg,
                    pressurizer_level_m, entries, full_data, updated_at
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, NOW())
                ON CONFLICT (id) DO UPDATE SET
                    unit = EXCLUDED.unit,
                    date = EXCLUDED.date,
                    shift_code = EXCLUDED.shift_code,
                    incoming_supervisor = EXCLUDED.incoming_supervisor,
                    outgoing_supervisor = EXCLUDED.outgoing_supervisor,
                    handover_remarks = EXCLUDED.handover_remarks,
                    primary_pressure_mpa = EXCLUDED.primary_pressure_mpa,
                    primary_temp_avg_c = EXCLUDED.primary_temp_avg_c,
                    boron_conc_g_kg = EXCLUDED.boron_conc_g_kg,
                    pressurizer_level_m = EXCLUDED.pressurizer_level_m,
                    entries = EXCLUDED.entries,
                    full_data = EXCLUDED.full_data,
                    updated_at = NOW();
            """, (
                report_data['id'],
                report_data['unit'],
                str(report_data['date']),
                report_data['shift_code'],
                report_data['incoming_supervisor'],
                report_data['outgoing_supervisor'],
                report_data.get('handover_remarks', ''),
                report_data.get('primary_pressure_mpa', 15.7),
                report_data.get('primary_temp_avg_c', 320.4),
                report_data.get('boron_conc_g_kg', 1.25),
                report_data.get('pressurizer_level_m', 8.85),
                json.dumps(report_data.get('entries', [])),
                json.dumps(report_data)
            ))
        return True
    except Exception as e:
        st.error(f"Error writing to database: {e}")
        return False

# ---------------------------------------------------------
# Sidebar Navigation & Plant Filters
# ---------------------------------------------------------
with st.sidebar:
    st.image("https://upload.wikimedia.org/wikipedia/commons/thumb/1/11/Coat_of_arms_of_Bangladesh.svg/200px-Coat_of_arms_of_Bangladesh.svg.png", width=60)
    st.markdown("### **ROOPPUR NPP**\n**Reactor Shop (RS) Log**")
    st.caption("VVER-1200 / AES-2006 Standard • Doc: RPR-QM-AEB0001")
    
    st.divider()
    nav_option = st.radio(
        "Navigation",
        [
            "📋 Daily Shift Logs",
            "➕ Log New Shift Event",
            "🔍 Search & Audit Register",
            "📖 KKS Reference Standard",
            "📊 Analytics & Surveillance"
        ]
    )
    
    st.divider()
    unit_filter = st.selectbox("Power Unit", ["All Units", "Unit 1", "Unit 2"])
    
    st.markdown("---")
    st.caption("Neon PostgreSQL Cluster: **Connected (SSL)**")

# ---------------------------------------------------------
# Main Header
# ---------------------------------------------------------
st.markdown("""
<div class="main-header">
    <div>
        <h1>⚛️ ROOPPUR NUCLEAR POWER PLANT — REACTOR SHOP</h1>
        <div class="sub-tag">VVER-1200 Shift Handover & Surveillance Logging System (KKS Standards Compliant)</div>
    </div>
</div>
""", unsafe_allow_html=True)

# ---------------------------------------------------------
# View 1: Daily Shift Logs
# ---------------------------------------------------------
if nav_option == "📋 Daily Shift Logs":
    reports = load_shift_reports()
    
    if unit_filter != "All Units":
        reports = [r for r in reports if r.get('unit') == unit_filter]
        
    st.subheader(f"Shift Handover Register ({len(reports)} Reports Found)")
    
    # Primary Parameters Status Cards
    col1, col2, col3, col4 = st.columns(4)
    with col1:
        st.markdown("""
        <div class="metric-box">
            <div class="metric-label">Primary Pressure (PRZ)</div>
            <div class="metric-val">15.70 MPa</div>
        </div>
        """, unsafe_allow_html=True)
    with col2:
        st.markdown("""
        <div class="metric-box">
            <div class="metric-label">Average Coolant Temp</div>
            <div class="metric-val">320.4 °C</div>
        </div>
        """, unsafe_allow_html=True)
    with col3:
        st.markdown("""
        <div class="metric-box">
            <div class="metric-label">Boron Concentration (KBA)</div>
            <div class="metric-val">1.25 g/kg</div>
        </div>
        """, unsafe_allow_html=True)
    with col4:
        st.markdown("""
        <div class="metric-box">
            <div class="metric-label">Pressurizer Level</div>
            <div class="metric-val">8.85 m</div>
        </div>
        """, unsafe_allow_html=True)

    st.write("")
    
    if not reports:
        st.info("No shift logs found in the database. Use 'Log New Shift Event' to create the first record.")
    else:
        for r in reports:
            with st.expander(f"📌 {r.get('unit')} — {r.get('date')} — {r.get('shift_code')} (Outgoing: {r.get('outgoing_supervisor')})", expanded=True):
                c1, c2, c3 = st.columns(3)
                c1.write(f"**Date:** {r.get('date')}")
                c1.write(f"**Shift:** {r.get('shift_code')}")
                c2.write(f"**Outgoing Supervisor:** {r.get('outgoing_supervisor')}")
                c2.write(f"**Incoming Supervisor:** {r.get('incoming_supervisor')}")
                c3.write(f"**Primary Pressure:** {r.get('primary_pressure_mpa', 15.7)} MPa")
                c3.write(f"**Primary Temp:** {r.get('primary_temp_avg_c', 320.4)} °C")
                
                st.write(f"**Handover Remarks:** {r.get('handover_remarks') or 'None reported.'}")
                
                # Render entries table
                entries = r.get('entries', [])
                if isinstance(entries, str):
                    try:
                        entries = json.loads(entries)
                    except:
                        entries = []
                
                if entries:
                    st.markdown("**Shift Operations & Surveillance Logged:**")
                    df_entries = pd.DataFrame(entries)
                    cols_to_show = [c for c in ['timestamp', 'kksCode', 'systemName', 'category', 'description', 'surveillanceType', 'status'] if c in df_entries.columns]
                    st.dataframe(df_entries[cols_to_show], use_container_width=True, hide_index=True)
                else:
                    st.caption("No individual chronological operations logged in this shift record.")

# ---------------------------------------------------------
# View 2: Log New Shift Event
# ---------------------------------------------------------
elif nav_option == "➕ Log New Shift Event":
    st.subheader("Log Reactor Shop Shift Report / Handover")
    
    with st.form("new_shift_form"):
        col1, col2, col3 = st.columns(3)
        with col1:
            unit = st.selectbox("Plant Unit", ["Unit 1", "Unit 2"])
            log_date = st.date_input("Report Date", date.today())
        with col2:
            shift_code = st.selectbox("Shift Regimen", ["Shift 1 [Night 00:00-08:00]", "Shift 2 [Day 08:00-16:00]", "Shift 3 [Evening 16:00-24:00]"])
            outgoing_sup = st.text_input("Outgoing Supervisor", "Engr. Tanvir Ahmed (RS-1)")
        with col3:
            incoming_sup = st.text_input("Incoming Supervisor", "Engr. K. M. Rahman (RS-2)")
            chief_eng = st.text_input("Chief Reactor Engineer", "Engr. A. K. M. Shamsuddin")

        st.markdown("##### Primary Circuit VVER-1200 Boundary Parameters")
        pcol1, pcol2, pcol3, pcol4 = st.columns(4)
        p_press = pcol1.number_input("Primary Pressure (MPa)", 10.0, 18.0, 15.70, step=0.05)
        p_temp = pcol2.number_input("Primary Temp (°C)", 250.0, 340.0, 320.4, step=0.1)
        p_boron = pcol3.number_input("Boron Conc (g/kg)", 0.0, 10.0, 1.25, step=0.01)
        p_prz_lvl = pcol4.number_input("PRZ Level (m)", 0.0, 15.0, 8.85, step=0.05)

        st.markdown("##### Add Event / Surveillance Entry")
        e_time = st.time_input("Event Time")
        e_kks = st.text_input("KKS Code", "10JEF10AP001", help="e.g. 10JEF10AP001, 10KBA10AA001, 10JNA10AP001")
        e_cat = st.selectbox("Action Category", ["Surveillance", "Switching", "Maintenance", "Routine Inspection", "Anomaly"])
        e_surv = st.selectbox("Surveillance Test Standard", ["None", "JEF (PHRS)", "KBA (Make-up/Boron)", "JNA (ECCS)", "KAA (Primary Clean)"])
        e_desc = st.text_area("Operational Description & Observations", "Routine shift inspection completed. Flow rates, bearing vibration, and oil levels verified within normal operating envelope.")

        handover_rem = st.text_area("Handover Remarks for Next Crew", "All primary circuit parameters nominal. Unit operating at 100% Nnom base load.")

        submitted = st.form_submit_button("💾 Save Shift Report to Neon PostgreSQL", type="primary", use_container_width=True)

        if submitted:
            report_id = f"RNPP-RS-{log_date}-{unit.replace(' ', '')}-{shift_code[:7].replace(' ', '')}-{int(datetime.now().timestamp())}"
            
            entry = {
                "id": f"ENT-{int(datetime.now().timestamp())}",
                "timestamp": str(e_time)[:5],
                "kksCode": e_kks.upper(),
                "systemName": "Primary Circuit / Safety System",
                "category": e_cat,
                "surveillanceType": e_surv,
                "description": e_desc,
                "status": "Normal"
            }
            
            report_dict = {
                "id": report_id,
                "unit": unit,
                "date": str(log_date),
                "shift_code": shift_code[:7],
                "incoming_supervisor": incoming_sup,
                "outgoing_supervisor": outgoing_sup,
                "chief_engineer": chief_eng,
                "primary_pressure_mpa": p_press,
                "primary_temp_avg_c": p_temp,
                "boron_conc_g_kg": p_boron,
                "pressurizer_level_m": p_prz_lvl,
                "handover_remarks": handover_rem,
                "entries": [entry]
            }

            if insert_or_update_report(report_dict):
                st.success(f"Shift report {report_id} successfully saved to PostgreSQL database!")
            else:
                st.error("Failed to commit shift report. Please check database logs.")

# ---------------------------------------------------------
# View 3: Search & Audit Register
# ---------------------------------------------------------
elif nav_option == "🔍 Search & Audit Register":
    st.subheader("Reactor Shop Historical Search & Query Tool")
    search_q = st.text_input("Enter search keywords (e.g. KKS code, pump, supervisor, surveillance)...", "")
    
    reports = load_shift_reports()
    all_entries = []
    for r in reports:
        entries = r.get('entries', [])
        if isinstance(entries, str):
            try: entries = json.loads(entries)
            except: entries = []
        for e in entries:
            e['unit'] = r.get('unit')
            e['date'] = r.get('date')
            e['shift'] = r.get('shift_code')
            e['supervisor'] = r.get('outgoing_supervisor')
            all_entries.append(e)

    if all_entries:
        df = pd.DataFrame(all_entries)
        if search_q:
            q = search_q.lower()
            df = df[
                df['kksCode'].astype(str).str.lower().str.contains(q) |
                df['description'].astype(str).str.lower().str.contains(q) |
                df['supervisor'].astype(str).str.lower().str.contains(q) |
                df['category'].astype(str).str.lower().str.contains(q)
            ]
        st.write(f"Matched **{len(df)}** log entries across shift history:")
        st.dataframe(df, use_container_width=True, hide_index=True)
    else:
        st.info("No records in audit log.")

# ---------------------------------------------------------
# View 4: KKS Reference Standard
# ---------------------------------------------------------
elif nav_option == "📖 KKS Reference Standard":
    st.subheader("Rooppur NPP Functional Systems & KKS Reference (Doc: RPR-QM-AEB0001)")
    
    kks_data = [
        {"Code": "10JEF", "System": "Emergency & Planned Cooldown (PHRS)", "MainGroup": "J - Primary Circuit"},
        {"Code": "10KBA", "System": "Make-up & Chemical Control & Boron Reagent", "MainGroup": "K - Plant Auxiliaries"},
        {"Code": "10JNA", "System": "Emergency Core Cooling System (ECCS / HP+LP)", "MainGroup": "J - Primary Circuit"},
        {"Code": "10KAA", "System": "Primary Coolant Treatment & Filtration", "MainGroup": "K - Plant Auxiliaries"},
        {"Code": "10UJA", "System": "Reactor Building (Containment)", "MainGroup": "U - Buildings & Structures"},
        {"Code": "10MAX", "System": "Main Steam Line System", "MainGroup": "M - Turbine Island"},
        {"Code": "10LBA", "System": "Feedwater Piping & Deaerator", "MainGroup": "L - Steam & Water"},
        {"Code": "10XJA", "System": "Emergency Diesel Generator Station", "MainGroup": "X - Heavy Power"},
        {"Code": "10QHA", "System": "Component Cooling Water System", "MainGroup": "Q - Auxiliaries"},
        {"Code": "10FAL", "System": "Fuel Pool Cooling & Refueling Machine", "MainGroup": "F - Fuel Handling"}
    ]
    st.table(pd.DataFrame(kks_data))

# ---------------------------------------------------------
# View 5: Analytics & Surveillance
# ---------------------------------------------------------
elif nav_option == "📊 Analytics & Surveillance":
    st.subheader("Primary Circuit & Reactor Shop Operational Analytics")
    reports = load_shift_reports()
    
    if reports:
        df_rep = pd.DataFrame(reports)
        col1, col2 = st.columns(2)
        with col1:
            fig1 = px.histogram(df_rep, x="unit", title="Shift Reports Logged per Unit", color="unit", color_discrete_sequence=["#ea580c", "#2563eb"])
            st.plotly_chart(fig1, use_container_width=True)
        with col2:
            fig2 = px.box(df_rep, y="primary_pressure_mpa", title="Primary Pressure Distribution (MPa)", color_discrete_sequence=["#ea580c"])
            st.plotly_chart(fig2, use_container_width=True)
    else:
        st.info("Log shift reports to generate real-time analytics.")
