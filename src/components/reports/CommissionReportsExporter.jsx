import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Download, FileSpreadsheet, Loader2 } from "lucide-react";
import { format as formatDate } from "date-fns";

export default function CommissionReportsExporter() {
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [reportType, setReportType] = useState("all_referrals");
  const [dateRange, setDateRange] = useState("30");
  const [fileFormat, setFileFormat] = useState("csv");

  const handleExport = async () => {
    setIsExporting(true);
    try {
      let data = [];
      let filename = "";

      // Fetch data based on report type
      if (reportType === "all_referrals") {
        const referrals = await base44.entities.AffiliateReferral.list();
        
        // Filter by date range
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - parseInt(dateRange));
        
        const filtered = dateRange === "all" 
          ? referrals 
          : referrals.filter(r => new Date(r.conversion_timestamp) >= cutoffDate);

        data = filtered.map(r => ({
          "Referral ID": r.id,
          "Order ID": r.order_id,
          "Affiliate Email": r.affiliate_email,
          "Buyer Name": r.buyer_name,
          "Item Name": r.item_name,
          "Item Type": r.item_type,
          "Order Amount": `$${((r.order_amount_cents || 0) / 100).toFixed(2)}`,
          "Commission": `$${((r.commission_cents || 0) / 100).toFixed(2)}`,
          "Status": r.status,
          "Conversion Date": r.conversion_timestamp ? formatDate(new Date(r.conversion_timestamp), 'yyyy-MM-dd HH:mm:ss') : "",
          "Approved Date": r.approved_at ? formatDate(new Date(r.approved_at), 'yyyy-MM-dd HH:mm:ss') : "",
          "Paid Date": r.paid_at ? formatDate(new Date(r.paid_at), 'yyyy-MM-dd HH:mm:ss') : ""
        }));
        filename = `affiliate_referrals_${formatDate(new Date(), 'yyyy-MM-dd')}`;

      } else if (reportType === "by_affiliate") {
        const referrals = await base44.entities.AffiliateReferral.list();
        const accounts = await base44.entities.AffiliateAccount.list();

        // Group by affiliate
        const byAffiliate = {};
        referrals.forEach(r => {
          if (!byAffiliate[r.affiliate_email]) {
            const account = accounts.find(a => a.user_email === r.affiliate_email);
            byAffiliate[r.affiliate_email] = {
              email: r.affiliate_email,
              name: account?.display_name || account?.user_name || r.affiliate_email,
              totalEarnings: 0,
              pendingEarnings: 0,
              paidEarnings: 0,
              conversions: 0
            };
          }
          byAffiliate[r.affiliate_email].totalEarnings += (r.commission_cents || 0) / 100;
          byAffiliate[r.affiliate_email].conversions += 1;
          
          if (r.status === 'paid') {
            byAffiliate[r.affiliate_email].paidEarnings += (r.commission_cents || 0) / 100;
          } else {
            byAffiliate[r.affiliate_email].pendingEarnings += (r.commission_cents || 0) / 100;
          }
        });

        data = Object.values(byAffiliate).map(a => ({
          "Affiliate Email": a.email,
          "Affiliate Name": a.name,
          "Total Conversions": a.conversions,
          "Total Earnings": `$${a.totalEarnings.toFixed(2)}`,
          "Pending": `$${a.pendingEarnings.toFixed(2)}`,
          "Paid Out": `$${a.paidEarnings.toFixed(2)}`
        }));
        filename = `affiliate_summary_${formatDate(new Date(), 'yyyy-MM-dd')}`;

      } else if (reportType === "payouts") {
        const payouts = await base44.entities.AffiliatePayout.list();
        
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - parseInt(dateRange));
        
        const filtered = dateRange === "all" 
          ? payouts 
          : payouts.filter(p => new Date(p.created_date) >= cutoffDate);

        data = filtered.map(p => ({
          "Payout ID": p.id,
          "Affiliate Email": p.affiliate_email,
          "Affiliate Name": p.affiliate_name,
          "Amount": `$${((p.amount_cents || 0) / 100).toFixed(2)}`,
          "Method": p.method,
          "Status": p.status,
          "Referrals": p.referral_count || 0,
          "Requested Date": formatDate(new Date(p.created_date), 'yyyy-MM-dd HH:mm:ss'),
          "Processed Date": p.processed_at ? formatDate(new Date(p.processed_at), 'yyyy-MM-dd HH:mm:ss') : "",
          "Completed Date": p.completed_at ? formatDate(new Date(p.completed_at), 'yyyy-MM-dd HH:mm:ss') : ""
        }));
        filename = `affiliate_payouts_${formatDate(new Date(), 'yyyy-MM-dd')}`;
      }

      // Generate CSV
      if (data.length === 0) {
        toast({
          title: "No Data",
          description: "No data available for export",
          variant: "destructive"
        });
        setIsExporting(false);
        return;
      }

      const headers = Object.keys(data[0]);
      const csvContent = [
        headers.join(','),
        ...data.map(row => 
          headers.map(header => {
            const value = row[header]?.toString() || '';
            // Escape commas and quotes
            return value.includes(',') || value.includes('"') 
              ? `"${value.replace(/"/g, '""')}"` 
              : value;
          }).join(',')
        )
      ].join('\n');

      // Download file
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `${filename}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast({
        title: "Export Successful! 📊",
        description: `Exported ${data.length} records`
      });

      setIsOpen(false);
    } catch (error) {
      console.error("Export error:", error);
      toast({
        title: "Export Failed",
        description: "Failed to export report. Please try again.",
        variant: "destructive"
      });
    }
    setIsExporting(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="border-2">
          <Download className="w-4 h-4 mr-2" />
          Export Reports
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Export Commission Reports</DialogTitle>
          <DialogDescription>
            Generate detailed commission reports
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Report Type */}
          <div>
            <Label>Report Type</Label>
            <Select value={reportType} onValueChange={setReportType}>
              <SelectTrigger className="mt-2">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all_referrals">
                  <div className="flex items-center gap-2">
                    <FileSpreadsheet className="w-4 h-4" />
                    All Referrals
                  </div>
                </SelectItem>
                <SelectItem value="by_affiliate">
                  <div className="flex items-center gap-2">
                    <FileSpreadsheet className="w-4 h-4" />
                    By Affiliate
                  </div>
                </SelectItem>
                <SelectItem value="payouts">
                  <div className="flex items-center gap-2">
                    <FileSpreadsheet className="w-4 h-4" />
                    Payout History
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Date Range */}
          <div>
            <Label>Date Range</Label>
            <Select value={dateRange} onValueChange={setDateRange}>
              <SelectTrigger className="mt-2">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">Last 7 days</SelectItem>
                <SelectItem value="30">Last 30 days</SelectItem>
                <SelectItem value="90">Last 90 days</SelectItem>
                <SelectItem value="365">Last year</SelectItem>
                <SelectItem value="all">All time</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Format */}
          <div>
            <Label>Format</Label>
            <Select value={fileFormat} onValueChange={setFileFormat}>
              <SelectTrigger className="mt-2">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="csv">CSV (Excel)</SelectItem>
                <SelectItem value="json" disabled>JSON (Coming Soon)</SelectItem>
                <SelectItem value="pdf" disabled>PDF (Coming Soon)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button
            onClick={handleExport}
            disabled={isExporting}
            className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700"
          >
            {isExporting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Download className="w-4 h-4 mr-2" />
                Generate Report
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}