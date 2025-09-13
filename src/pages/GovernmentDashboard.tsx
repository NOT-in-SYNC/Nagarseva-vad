import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Download, Filter, MapPin, ShieldCheck, BarChart3, PieChart as PieChartIcon, TrendingUp, Clock } from "lucide-react";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Bar, BarChart, CartesianGrid, Pie, PieChart, XAxis, YAxis, Cell } from "recharts";
import { reportStorage, CivicReport } from "@/lib/reportStorage";
import { motion } from "framer-motion";

type GovReport = {
  id: number | string;
  title: string;
  issue_type: string;
  subcategory: string | null;
  area: string;
  latitude: number;
  longitude: number;
  status: "Reported" | "In Progress" | "Resolved";
  priority: "Low" | "Medium" | "High";
  timestamp: Date;
  resolved_at: Date | null;
  assigned_to: string | null;
  reporter: string;
  reporter_phone: string;
  photo_url: string | null;
  description: string;
};

export const SAMPLE_REPORTS: GovReport[] = [
  { id: 1, title: "Large Pothole near Crossroad", issue_type: "Potholes", subcategory: "Filling of Potholes and Charies of Public Roads", area: "Alkapuri", latitude: 22.337, longitude: 73.123, status: "Reported", priority: "High", timestamp: new Date(), resolved_at: null, assigned_to: null, reporter: "Rohit Sharma", reporter_phone: "9876543210", photo_url: null, description: "Huge pothole making road unsafe for vehicles." },
  { id: 2, title: "Damaged Road Divider", issue_type: "Potholes", subcategory: "Damaged Road Divider", area: "Gotri", latitude: 22.310, longitude: 73.150, status: "In Progress", priority: "Medium", timestamp: new Date(Date.now() - 86400000), resolved_at: null, assigned_to: "Road Dept", reporter: "Mehul Patel", reporter_phone: "9123456789", photo_url: null, description: "Divider broken, creating traffic hazard." },
  { id: 3, title: "Garbage Overflow near Market", issue_type: "Garbage", subcategory: "Container/Dustbin Spot Not Lifted", area: "Manjalpur", latitude: 22.274, longitude: 73.188, status: "Reported", priority: "High", timestamp: new Date(), resolved_at: null, assigned_to: null, reporter: "Neha Patel", reporter_phone: "9988776655", photo_url: null, description: "Overflowing garbage attracting stray animals." },
  { id: 4, title: "Construction Waste Dumped", issue_type: "Garbage", subcategory: "Lifting of Construction and Demolition Waste", area: "Vasna Bhayli Main Road", latitude: 22.301, longitude: 73.119, status: "In Progress", priority: "Medium", timestamp: new Date(Date.now() - 2 * 86400000), resolved_at: null, assigned_to: "Sanitation Dept", reporter: "Rajesh Iyer", reporter_phone: "9090909090", photo_url: null, description: "Debris dumped on roadside causing inconvenience." },
  { id: 5, title: "Street Light Not Working", issue_type: "Street Light", subcategory: "LED Light Not Working", area: "Akota", latitude: 22.305, longitude: 73.159, status: "Reported", priority: "Low", timestamp: new Date(), resolved_at: null, assigned_to: null, reporter: "Vikram Joshi", reporter_phone: "9876501234", photo_url: null, description: "LED streetlight has been off for 2 nights." },
  { id: 6, title: "Pole in Dangerous Condition", issue_type: "Street Light", subcategory: "Pole is in Dangerous Condition", area: "Old Padra Road", latitude: 22.305, longitude: 73.166, status: "Resolved", priority: "High", timestamp: new Date(Date.now() - 3 * 86400000), resolved_at: new Date(), assigned_to: "Electrical Dept", reporter: "Priya Singh", reporter_phone: "9898989898", photo_url: null, description: "Pole leaning dangerously, repaired after complaint." },
  { id: 7, title: "Blocked Drain Causing Waterlogging", issue_type: "Waterlogging", subcategory: "Blocked Stormwater Drain Grills", area: "Manjalpur", latitude: 22.274, longitude: 73.188, status: "In Progress", priority: "High", timestamp: new Date(), resolved_at: null, assigned_to: "Drainage Dept", reporter: "Arjun Desai", reporter_phone: "9811112233", photo_url: null, description: "Drain blocked, waterlogging during rains." },
  { id: 8, title: "Mosquito Breeding in Stagnant Water", issue_type: "Waterlogging", subcategory: "Stagnant Water Causing Mosquito Breeding", area: "Gotri", latitude: 22.310, longitude: 73.150, status: "Reported", priority: "Medium", timestamp: new Date(), resolved_at: null, assigned_to: null, reporter: "Kavita Shah", reporter_phone: "9822223344", photo_url: null, description: "Stagnant water behind colony attracting mosquitoes." },
  { id: 9, title: "Damaged Footpath", issue_type: "Potholes", subcategory: "Repairing of Damaged Footpath", area: "Akota", latitude: 22.305, longitude: 73.159, status: "Reported", priority: "Low", timestamp: new Date(), resolved_at: null, assigned_to: null, reporter: "Sanjay Trivedi", reporter_phone: "9833334455", photo_url: null, description: "Broken tiles on footpath near school." },
  { id: 10, title: "Dustbin Spot Not Cleaned", issue_type: "Garbage", subcategory: "Container/Dustbin Spot Not Cleaned Properly", area: "Alkapuri", latitude: 22.337, longitude: 73.123, status: "Resolved", priority: "Medium", timestamp: new Date(Date.now() - 4 * 86400000), resolved_at: new Date(), assigned_to: "Sanitation Dept", reporter: "Ritu Kapoor", reporter_phone: "9844445566", photo_url: null, description: "Dustbin area was neglected but now cleaned." },
  { id: 11, title: "Sparking on Street Light Pole", issue_type: "Street Light", subcategory: "Sparking on Street Light Pole", area: "Gotri", latitude: 22.310, longitude: 73.150, status: "In Progress", priority: "High", timestamp: new Date(), resolved_at: null, assigned_to: "Electrical Dept", reporter: "Manish Jain", reporter_phone: "9855556677", photo_url: null, description: "Dangerous sparks noticed on streetlight pole." },
  { id: 12, title: "Waterlogging Around School", issue_type: "Waterlogging", subcategory: "Waterlogging Around Schools/Hospitals", area: "Vasna Bhayli Main Road", latitude: 22.301, longitude: 73.119, status: "Reported", priority: "High", timestamp: new Date(), resolved_at: null, assigned_to: null, reporter: "Zoya Khan", reporter_phone: "9866667788", photo_url: null, description: "School entrance flooded after rains." },
  { id: 13, title: "Footpath Not Cleaned", issue_type: "Garbage", subcategory: "Cleaning of Footpath (Walkways)", area: "Old Padra Road", latitude: 22.305, longitude: 73.166, status: "Reported", priority: "Low", timestamp: new Date(), resolved_at: null, assigned_to: null, reporter: "Deepak Mehta", reporter_phone: "9877778899", photo_url: null, description: "Footpath littered with plastic waste." },
  { id: 14, title: "Patch Work Needed on Crossing", issue_type: "Potholes", subcategory: "Patch Work on Road Crossing and Municipal Roads", area: "Manjalpur", latitude: 22.274, longitude: 73.188, status: "In Progress", priority: "Medium", timestamp: new Date(), resolved_at: null, assigned_to: "Road Dept", reporter: "Harsh Modi", reporter_phone: "9888889900", photo_url: null, description: "Crossroad patch broken, needs repair." },
  { id: 15, title: "Switching ON/OFF Time Problem", issue_type: "Street Light", subcategory: "Switching ON/OFF Time Problem", area: "Alkapuri", latitude: 22.337, longitude: 73.123, status: "Resolved", priority: "Low", timestamp: new Date(Date.now() - 5 * 86400000), resolved_at: new Date(), assigned_to: "Electrical Dept", reporter: "Parul Soni", reporter_phone: "9899990011", photo_url: null, description: "Street lights turning off too early in morning." },
  { id: 16, title: "Damaged Drain Covers", issue_type: "Waterlogging", subcategory: "Damaged or Missing Drain Covers", area: "Akota", latitude: 22.305, longitude: 73.159, status: "Reported", priority: "Medium", timestamp: new Date(), resolved_at: null, assigned_to: null, reporter: "Shreya Rao", reporter_phone: "9900011223", photo_url: null, description: "Broken drain covers posing danger." },
  { id: 17, title: "Curb Stones Dirty", issue_type: "Garbage", subcategory: "Cleaning Related to Railing and Curb Stones", area: "Gotri", latitude: 22.310, longitude: 73.150, status: "In Progress", priority: "Low", timestamp: new Date(), resolved_at: null, assigned_to: "Sanitation Dept", reporter: "Kiran Shah", reporter_phone: "9911122233", photo_url: null, description: "Curb stones uncleaned for weeks." },
  { id: 18, title: "Remove Fallen Tree on Road", issue_type: "Potholes", subcategory: "Remove Fallen Trees", area: "Vasna Bhayli Main Road", latitude: 22.301, longitude: 73.119, status: "Resolved", priority: "High", timestamp: new Date(Date.now() - 2 * 86400000), resolved_at: new Date(), assigned_to: "Green Dept", reporter: "Ramesh Kumar", reporter_phone: "9922233344", photo_url: null, description: "Tree blocking road after storm, cleared now." },
  { id: 19, title: "Tube Light Not Working", issue_type: "Street Light", subcategory: "Tube Light Not Working", area: "Manjalpur", latitude: 22.274, longitude: 73.188, status: "Reported", priority: "Low", timestamp: new Date(), resolved_at: null, assigned_to: null, reporter: "Sonal Deshmukh", reporter_phone: "9933344455", photo_url: null, description: "Tube light not working near bus stop." },
  { id: 20, title: "Flooded Low-Lying Area", issue_type: "Waterlogging", subcategory: "Low-Lying Area Flooded During Rain", area: "Old Padra Road", latitude: 22.305, longitude: 73.166, status: "In Progress", priority: "High", timestamp: new Date(), resolved_at: null, assigned_to: "Drainage Dept", reporter: "Anil Sharma", reporter_phone: "9944455566", photo_url: null, description: "Severe flooding after heavy rainfall." }
];

const AREAS = ["Alkapuri","Akota","Gotri","Manjalpur","Vasna Bhayli Main Road","Old Padra Road"];
const ISSUE_TYPES = ["Potholes","Garbage","Street Light","Waterlogging"];

const ISSUE_SUBCATEGORIES: Record<string, string[]> = {
  "Street Light": [
    "Area Street Light Not Working",
    "Electric Shock / Current Leakage on Pole",
    "Insufficient Lighting",
    "LED Light Not Working",
    "Overhead Line Problem",
    "Pole is in Dangerous Condition",
    "Removal of Unserviceable Street Light",
    "Sodium Light Not Working",
    "Sparking on Street Light Pole",
    "Switching ON/OFF Time Problem",
    "Tube Light Not Working",
    "Other"
  ],
  "Potholes": [
    "Complaints Regarding Jungle Cutting",
    "Damaged Road Divider",
    "Damaged Road",
    "Filling of Potholes and Charies of Public Roads",
    "Leveling of Trench to Match Existing Surface and Road",
    "Patch Work on Road Crossing and Municipal Roads",
    "Remove Fallen Trees",
    "Remove Wastage of Damaged Roadside Divider",
    "Repairing of Damaged Divider’s Railing",
    "Repairing of Damaged Footpath",
    "Other"
  ],
  "Garbage": [
    "Cleaning of Footpath (Walkways)",
    "Cleaning Related to Railing and Curb Stones",
    "Cleaning Vicinity of Dividers",
    "Cleaning-Scraping Not Carried Out",
    "Cleaning-Scraping Not Proper",
    "Container/Dustbin Spot Not Cleaned Properly",
    "Container/Dustbin Spot Not Lifted",
    "Lifting of Building Materials",
    "Lifting of Construction and Demolition Waste",
    "Other"
  ],
  "Waterlogging": [
    "Water Accumulation Due to Blocked Drains",
    "Sewage Overflow Mixing with Rainwater",
    "Stagnant Water Causing Mosquito Breeding",
    "Waterlogging Around Public Transport Stops",
    "Water Overflow From Nearby Lakes/Ponds",
    "Low-Lying Area Flooded During Rain",
    "Blocked Stormwater Drain Grills",
    "Damaged or Missing Drain Covers",
    "Waterlogging Around Schools/Hospitals",
    "Other"
  ]
};

interface AutoAssignRule {
  id: string;
  filters: { area: string; issue: string; sub: string; status: string };
  assignTo: string;
  createdAt: Date;
  expiresAt: Date;
}

const GovernmentDashboard = () => {
  const [map, setMap] = useState<L.Map | null>(null);
  const [filters, setFilters] = useState({ area: "All", issue: "All", sub: "All", status: "All" });
  const [govReports, setGovReports] = useState<GovReport[]>(SAMPLE_REPORTS);
  const [showHeat, setShowHeat] = useState(false);
  const [autoAssignRules, setAutoAssignRules] = useState<AutoAssignRule[]>([]);
  const [currentTime, setCurrentTime] = useState(new Date());

  // Timer effect for auto-assign rules and real-time updates
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
      
      // Clean up expired rules
      setAutoAssignRules(prev => 
        prev.filter(rule => rule.expiresAt > new Date())
      );
    }, 1000);
    
    return () => clearInterval(timer);
  }, []);

  // Merge citizen reports (from local storage) as basic items
  useEffect(() => {
    reportStorage.getAllReports().then((list: CivicReport[]) => {
      const converted: GovReport[] = list.map((r, idx) => ({
        id: `C-${r.id}`,
        title: `${r.issueType} reported`,
        issue_type: r.issueType === 'Street Light' ? 'Street Light' : r.issueType === 'Water Issue' ? 'Waterlogging' : r.issueType === 'Pothole' ? 'Potholes' : r.issueType,
        subcategory: r.subcategory || null,
        area: r.location.address.split(',')[0] || 'Alkapuri',
        latitude: r.location.latitude,
        longitude: r.location.longitude,
        status: 'Reported',
        priority: r.severity === 'high' ? 'High' : r.severity === 'medium' ? 'Medium' : 'Low',
        timestamp: r.submittedAt,
        resolved_at: null,
        assigned_to: null,
        reporter: 'Citizen',
        reporter_phone: '',
        photo_url: null,
        description: r.description
      }));
      
      // Apply auto-assign rules to new reports
      const processedReports = applyAutoAssignRules([...converted, ...SAMPLE_REPORTS]);
      setGovReports(processedReports);
    });
  }, [autoAssignRules]);

  const filtered = useMemo(() => {
    return govReports.filter(r =>
      (filters.area === 'All' || r.area === filters.area) &&
      (filters.issue === 'All' || r.issue_type === filters.issue) &&
      (filters.sub === 'All' || r.subcategory === filters.sub) &&
      (filters.status === 'All' || r.status === (filters.status as any))
    );
  }, [govReports, filters]);

  useEffect(() => {
    const m = L.map('gov-map').setView([22.3072, 73.1812], 12);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap' }).addTo(m);
    setMap(m);
    return () => m.remove();
  }, []);

  useEffect(() => {
    if (!map) return;
    const layer = L.layerGroup();
    filtered.forEach(r => {
      const color = r.issue_type === 'Potholes' ? '#ef4444' : r.issue_type === 'Garbage' ? '#f59e0b' : r.issue_type === 'Street Light' ? '#3b82f6' : '#14b8a6';
      const icon = L.divIcon({ html: `<div style="width:18px;height:18px;border-radius:50%;background:${color};box-shadow:0 0 0 4px ${color}33;animation:pulse 1.5s infinite"></div>`, className: 'pulse-marker' });
      const marker = L.marker([r.latitude, r.longitude], { icon }).bindPopup(`<b>${r.title}</b><br/>${r.area}<br/>${r.description}<br/><i>${r.subcategory || ''}</i>`);
      layer.addLayer(marker);
    });
    if (showHeat) {
      filtered.forEach(r => {
        const col = r.issue_type === 'Potholes' ? '#ef4444' : r.issue_type === 'Garbage' ? '#f59e0b' : r.issue_type === 'Street Light' ? '#3b82f6' : '#14b8a6';
        const circle = L.circle([r.latitude, r.longitude], { color: col, fillColor: col, fillOpacity: 0.2, radius: 300, weight: 1 });
        layer.addLayer(circle);
      });
    }
    layer.addTo(map);
    return () => { map.removeLayer(layer); };
  }, [map, filtered, showHeat]);

  const exportCsv = () => {
    const rows = filtered.map(r => ({ id: r.id, title: r.title, issue_type: r.issue_type, subcategory: r.subcategory || '', area: r.area, status: r.status, assigned_to: r.assigned_to || '' }));
    const header = Object.keys(rows[0] || {id:'',title:'',issue_type:'',subcategory:'',area:'',status:'',assigned_to:''}).join(',');
    const body = rows.map(r => Object.values(r).join(',')).join('\n');
    const blob = new Blob([header + '\n' + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url; link.download = 'reports.csv'; link.click();
    URL.revokeObjectURL(url);
  };

  const assignOne = async (id: number | string) => {
    const dept = window.prompt('Assign to department/team:');
    if (!dept) return;
    setGovReports(prev => prev.map(r => r.id === id ? { ...r, assigned_to: dept, status: 'In Progress' } : r));
    
    if (String(id).startsWith('C-')) {
      const citizenId = String(id).replace('C-', '');
      await reportStorage.updateReportStatus(citizenId, 'in-progress', dept);
    }
  };

  const resolveOne = async (id: number | string) => {
    setGovReports(prev => prev.map(r => r.id === id ? { ...r, status: 'Resolved', resolved_at: new Date() } : r));
    
    // Sync with citizen reports storage if it's a citizen report
    if (String(id).startsWith('C-')) {
      const citizenId = String(id).replace('C-', '');
      await reportStorage.updateReportStatus(citizenId, 'resolved');
    }
  };

  const bulkAssign = () => {
    const dept = window.prompt('Assign ALL filtered to department/team:');
    if (!dept) return;
    setGovReports(prev => prev.map(r => filtered.find(f => f.id === r.id) ? { ...r, assigned_to: dept, status: 'In Progress' } : r));
  };

  // Apply auto-assign rules to reports
  const applyAutoAssignRules = (reports: GovReport[]): GovReport[] => {
    return reports.map(report => {
      // Skip if already assigned or resolved
      if (report.assigned_to || report.status === 'Resolved') return report;
      
      // Find matching active rule
      const matchingRule = autoAssignRules.find(rule => {
        return rule.expiresAt > new Date() &&
               (rule.filters.area === 'All' || report.area === rule.filters.area) &&
               (rule.filters.issue === 'All' || report.issue_type === rule.filters.issue) &&
               (rule.filters.sub === 'All' || report.subcategory === rule.filters.sub) &&
               (rule.filters.status === 'All' || report.status === rule.filters.status);
      });
      
      if (matchingRule) {
        return {
          ...report,
          assigned_to: matchingRule.assignTo,
          status: 'In Progress' as any
        };
      }
      
      return report;
    });
  };

  const autoAssign = () => {
    // Check if filters are active (not all "All")
    const hasActiveFilters = filters.area !== 'All' || filters.issue !== 'All' || 
                            filters.sub !== 'All' || filters.status !== 'All';
    
    if (!hasActiveFilters) {
      alert('Please apply at least one filter before using Auto-Assign');
      return;
    }
    
    const dept = window.prompt('Assign matching reports to department/team:');
    if (!dept) return;
    
    // Create auto-assign rule
    const now = new Date();
    const rule: AutoAssignRule = {
      id: Date.now().toString(),
      filters: { ...filters },
      assignTo: dept,
      createdAt: now,
      expiresAt: new Date(now.getTime() + 24 * 60 * 60 * 1000) // 24 hours
    };
    
    setAutoAssignRules(prev => [...prev, rule]);
    
    // Apply to current filtered reports immediately
    setGovReports(prev => prev.map(r => 
      filtered.find(f => f.id === r.id) ? 
        { ...r, assigned_to: dept, status: 'In Progress' } : r
    ));
  };
  
  const removeAutoAssignRule = (ruleId: string) => {
    setAutoAssignRules(prev => prev.filter(rule => rule.id !== ruleId));
  };
  
  const formatTimeRemaining = (expiresAt: Date): string => {
    const remaining = expiresAt.getTime() - currentTime.getTime();
    const hours = Math.floor(remaining / (1000 * 60 * 60));
    const minutes = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m`;
  };
  
  // Custom tooltip renderer for charts
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="chart-tooltip">
          <p className="chart-tooltip-label">{`${label}`}</p>
          <p className="chart-tooltip-value">
            {`Reports: ${payload[0].value}`}
          </p>
        </div>
      );
    }
    return null;
  };
  
  const CustomPieTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="chart-tooltip">
          <p className="chart-tooltip-label">{payload[0].name}</p>
          <p className="chart-tooltip-value">
            {`Count: ${payload[0].value}`}
          </p>
        </div>
      );
    }
    return null;
  };

  const subOptions = useMemo(() => ISSUE_SUBCATEGORIES[filters.issue] || [], [filters.issue]);

  return (
    <div className="min-h-screen grid grid-cols-12 gap-4 p-4">
      {/* Left Sidebar */}
      <aside className="col-span-12 md:col-span-3 space-y-4">
        <Card className="p-4">
          <div className="flex items-center mb-3"><Filter className="w-4 h-4 mr-2" /><h2 className="font-semibold">Filters</h2></div>
          <div className="space-y-3 text-sm">
            <div>
              <div className="text-xs text-muted-foreground mb-1">Area</div>
              <select className="w-full border rounded-md p-2 bg-background" value={filters.area} onChange={(e)=>setFilters({...filters, area: e.target.value})}>
                <option>All</option>
                {AREAS.map(a => <option key={a}>{a}</option>)}
              </select>
            </div>
            <div>
              <div className="text-xs text-muted-foreground mb-1">Issue Type</div>
              <select className="w-full border rounded-md p-2 bg-background" value={filters.issue} onChange={(e)=>setFilters({...filters, issue: e.target.value, sub: 'All'})}>
                <option>All</option>
                {ISSUE_TYPES.map(i => <option key={i}>{i}</option>)}
              </select>
            </div>
            <div>
              <div className="text-xs text-muted-foreground mb-1">Sub-Category</div>
              <select className="w-full border rounded-md p-2 bg-background" value={filters.sub} onChange={(e)=>setFilters({...filters, sub: e.target.value})}>
                <option>All</option>
                {subOptions.map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <div className="text-xs text-muted-foreground mb-1">Status</div>
              <select className="w-full border rounded-md p-2 bg-background" value={filters.status} onChange={(e)=>setFilters({...filters, status: e.target.value})}>
                {['All','Reported','In Progress','Resolved'].map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
          </div>
        </Card>
        <Card className="p-4 space-y-2">
          <div className="flex items-center mb-1"><ShieldCheck className="w-4 h-4 mr-2" /><h2 className="font-semibold">Controls</h2></div>
          <Button variant="outline" className="w-full" onClick={bulkAssign}>Bulk Assign</Button>
          <Button variant="outline" className="w-full" onClick={autoAssign}>
            Auto-Assign {autoAssignRules.length > 0 && `(${autoAssignRules.length})`}
          </Button>
          <Button onClick={exportCsv} className="w-full"><Download className="w-4 h-4 mr-2"/>Export CSV</Button>
          
          {/* Active Auto-Assign Rules */}
          {autoAssignRules.length > 0 && (
            <div className="mt-4 space-y-2">
              <div className="text-xs font-medium text-foreground">Active Auto-Assign Rules:</div>
              {autoAssignRules.map(rule => (
                <div key={rule.id} className="bg-blue-50 border border-blue-200 rounded-lg p-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-medium text-blue-800">
                        {rule.assignTo}
                      </div>
                      <div className="text-xs text-blue-600">
                        {rule.filters.area !== 'All' ? `${rule.filters.area} • ` : ''}
                        {rule.filters.issue !== 'All' ? `${rule.filters.issue} • ` : ''}
                        {rule.filters.sub !== 'All' ? `${rule.filters.sub} • ` : ''}
                        {rule.filters.status !== 'All' ? `${rule.filters.status}` : ''}
                      </div>
                      <div className="text-xs text-blue-500">
                        Expires in {formatTimeRemaining(rule.expiresAt)}
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => removeAutoAssignRule(rule.id)}
                      className="h-6 w-6 p-0 text-blue-600 hover:text-blue-800"
                    >
                      ×
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
          
          <div className="flex items-center justify-between text-xs text-muted-foreground pt-2">
            <span>Heatmap</span>
            <input type="checkbox" checked={showHeat} onChange={(e)=>setShowHeat(e.target.checked)} />
          </div>
        </Card>
      </aside>

      {/* Center: Map & Table */}
      <main className="col-span-12 md:col-span-6 space-y-4">
        <Card className="p-2">
          <div id="gov-map" className="w-full h-[320px] rounded-md" />
        </Card>
        <Card className="p-0 overflow-hidden">
          <div className="overflow-auto max-h-[340px]">
            <table className="min-w-full text-sm">
              <thead className="sticky top-0 bg-background border-b">
                <tr>
                  {['ID','Title','Issue Type','Sub-Category','Area','Status','Assigned To','Actions'].map(h => (
                    <th key={h} className="text-left p-2 whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(r => (
                  <tr key={String(r.id)} className="border-b">
                    <td className="p-2">{String(r.id)}</td>
                    <td className="p-2">{r.title}</td>
                    <td className="p-2">{r.issue_type}</td>
                    <td className="p-2">{r.subcategory}</td>
                    <td className="p-2">{r.area}</td>
                    <td className="p-2">
                      <Badge>{r.status}</Badge>
                    </td>
                    <td className="p-2">{r.assigned_to || '-'}</td>
                    <td className="p-2 space-x-2">
                      <Button size="sm" variant="outline" onClick={()=>assignOne(r.id)}>Assign</Button>
                      <Button size="sm" disabled={r.status === 'Resolved'} onClick={()=>resolveOne(r.id)}>Resolve</Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </main>

      {/* Right Sidebar: Insights */}
      <aside className="col-span-12 md:col-span-3 space-y-4">
        {/* Glassmorphic Header */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-br from-white/20 to-white/5 backdrop-blur-lg border border-white/20 rounded-2xl p-6 shadow-xl"
        >
          <div className="flex items-center mb-6">
            <div className="p-2 bg-gradient-to-r from-blue-500 to-purple-500 rounded-xl">
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
            <h2 className="ml-3 text-lg font-bold text-foreground">📊 Insights</h2>
          </div>
          
          {/* Stat Cards */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <motion.div 
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1 }}
              className="bg-gradient-to-br from-yellow-400/20 to-orange-500/20 backdrop-blur-sm border border-yellow-400/30 rounded-xl p-4 text-center shadow-lg hover:shadow-2xl hover:scale-105 transition-all duration-300"
            >
              <div className="text-2xl font-bold text-[#facc15] mb-1">{govReports.length}</div>
              <div className="text-xs text-foreground/70">Total Reports</div>
            </motion.div>
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
              className="bg-gradient-to-br from-green-400/20 to-emerald-500/20 backdrop-blur-sm border border-green-400/30 rounded-xl p-4 text-center shadow-lg hover:shadow-2xl hover:scale-105 transition-all duration-300"
            >
              <div className="text-2xl font-bold text-green-500 mb-1">{govReports.filter(r=>r.status==='Resolved').length}</div>
              <div className="text-xs text-foreground/70 flex items-center justify-center">
                <Clock className="w-3 h-3 mr-1" />Resolved
              </div>
            </motion.div>
          </div>
          
          {/* Avg Resolution Time */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3 }}
            className="bg-gradient-to-br from-cyan-400/20 to-blue-500/20 backdrop-blur-sm border border-cyan-400/30 rounded-xl p-4 text-center shadow-lg"
          >
            <div className="text-lg font-bold text-cyan-400 mb-1">12h</div>
            <div className="text-xs text-foreground/70">Avg Resolution Time</div>
            <div className="w-full bg-gray-200 rounded-full h-1.5 mt-2">
              <div className="bg-gradient-to-r from-cyan-400 to-blue-500 h-1.5 rounded-full" style={{width: '65%'}}></div>
            </div>
          </motion.div>
        </motion.div>
        
        {/* Reports by Area */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-gradient-to-br from-white/20 to-white/5 backdrop-blur-lg border border-white/20 rounded-2xl p-6 shadow-xl"
        >
          <div className="flex items-center mb-4">
            <BarChart3 className="w-5 h-5 text-primary mr-2" />
            <h3 className="font-semibold text-foreground">📍 Reports by Area</h3>
          </div>
          <ChartContainer config={{}} className="h-48">
            <BarChart data={AREAS.map((area, index) => ({ 
              area: area.split(' ')[0], 
              count: filtered.filter(r=>r.area===area).length,
              fill: ['#06b6d4', '#f97316', '#8b5cf6', '#ef4444', '#10b981', '#eab308'][index % 6]
            }))}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
              <XAxis 
                dataKey="area" 
                tick={{ fontSize: 10, fill: 'rgba(0,0,0,0.6)' }}
                axisLine={{ stroke: 'rgba(255,255,255,0.2)' }}
              />
              <YAxis 
                tick={{ fontSize: 10, fill: 'rgba(0,0,0,0.6)' }}
                axisLine={{ stroke: 'rgba(255,255,255,0.2)' }}
              />
              <Bar dataKey="count" radius={[6, 6, 0, 0]} />
              <ChartTooltip content={CustomTooltip} />
            </BarChart>
          </ChartContainer>
        </motion.div>
        
        {/* Issue Type Donut Chart */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-gradient-to-br from-white/20 to-white/5 backdrop-blur-lg border border-white/20 rounded-2xl p-6 shadow-xl"
        >
          <div className="flex items-center mb-4">
            <PieChartIcon className="w-5 h-5 text-primary mr-2" />
            <h3 className="font-semibold text-foreground">⚡ By Issue Type</h3>
          </div>
          <div className="relative">
            <ChartContainer config={{}} className="h-48">
              <PieChart>
                <Pie 
                  dataKey="value" 
                  data={ISSUE_TYPES.map((type, index) => ({ 
                    name: type, 
                    value: filtered.filter(r=>r.issue_type===type).length,
                    fill: ['#ef4444', '#10b981', '#3b82f6', '#14b8a6'][index % 4]
                  }))}
                  cx="50%"
                  cy="50%"
                  innerRadius={30}
                  outerRadius={80}
                  paddingAngle={2}
                >
                  {ISSUE_TYPES.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={['#ef4444', '#10b981', '#3b82f6', '#14b8a6'][index % 4]} />
                  ))}
                </Pie>
                <ChartTooltip content={CustomPieTooltip} />
              </PieChart>
            </ChartContainer>
            
            {/* Center Total */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="text-center">
                <div className="text-2xl font-bold text-foreground">{filtered.length}</div>
                <div className="text-xs text-foreground/60">Total</div>
              </div>
            </div>
          </div>
          
          {/* Legend */}
          <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
            {ISSUE_TYPES.map((type, index) => {
              const count = filtered.filter(r=>r.issue_type===type).length;
              const colors = ['#ef4444', '#10b981', '#3b82f6', '#14b8a6'];
              return (
                <div key={type} className="flex items-center space-x-2">
                  <div 
                    className="w-3 h-3 rounded-full" 
                    style={{ backgroundColor: colors[index % 4] }}
                  ></div>
                  <span className="text-foreground/70">{type.split(' ')[0]}: {count}</span>
                </div>
              );
            })}
          </div>
        </motion.div>
      </aside>
    </div>
  );
};

export default GovernmentDashboard;


