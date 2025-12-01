import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Package, GraduationCap, Briefcase, FileText, Plus, Edit, Eye, TrendingUp, Trash2, PauseCircle, PlayCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { format } from "date-fns";
import { useToast } from "@/components/ui/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function MyContentTab({ products, courses, jobs, articles, userType, onRefresh }) {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [deleteDialog, setDeleteDialog] = useState({ open: false, item: null, type: null });
  const [isProcessing, setIsProcessing] = useState(false);

  const handleEdit = (item, type) => {
    const editUrls = {
      product: "EditProduct",
      course: "EditCourse",
      job: "EditJob",
      article: "EditArticle"
    };
    navigate(createPageUrl(editUrls[type]) + "?id=" + item.id);
  };

  const handleSuspend = async (item, type) => {
    setIsProcessing(true);
    try {
      const entity = type === 'product' ? base44.entities.Product :
                     type === 'course' ? base44.entities.Course :
                     type === 'job' ? base44.entities.Job :
                     base44.entities.Article;

      const newStatus = item.status === 'active' ? 'draft' : 'active';
      
      await entity.update(item.id, { status: newStatus });
      
      toast({
        title: newStatus === 'draft' ? "Suspended" : "Activated",
        description: `${type.charAt(0).toUpperCase() + type.slice(1)} status updated successfully`
      });

      await onRefresh();
    } catch (error) {
      console.error("Error updating status:", error);
      toast({
        title: "Error",
        description: "Failed to update status",
        variant: "destructive"
      });
    }
    setIsProcessing(false);
  };

  const handleDelete = async () => {
    if (!deleteDialog.item) return;

    setIsProcessing(true);
    try {
      const entity = deleteDialog.type === 'product' ? base44.entities.Product :
                     deleteDialog.type === 'course' ? base44.entities.Course :
                     deleteDialog.type === 'job' ? base44.entities.Job :
                     base44.entities.Article;

      await entity.delete(deleteDialog.item.id);
      
      toast({
        title: "Deleted",
        description: `${deleteDialog.type.charAt(0).toUpperCase() + deleteDialog.type.slice(1)} deleted successfully`
      });

      setDeleteDialog({ open: false, item: null, type: null });
      await onRefresh();
    } catch (error) {
      console.error("Error deleting:", error);
      toast({
        title: "Error",
        description: "Failed to delete item",
        variant: "destructive"
      });
    }
    setIsProcessing(false);
  };

  const ContentSection = ({ title, items, icon: Icon, type, color, createUrl, detailUrl }) => (
    <Card className="border-2">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Icon className={`w-5 h-5 ${color}`} />
            {title} ({items.length})
          </CardTitle>
          <Button
            onClick={() => navigate(createPageUrl(createUrl))}
            size="sm"
            className={`bg-gradient-to-r ${color.replace('text-', 'from-').replace('-600', '-500')} to-${color.split('-')[1]}-700 text-white`}
          >
            <Plus className="w-4 h-4 mr-2" />
            Add New
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <div className="text-center py-12">
            <Icon className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-600">No {title.toLowerCase()} yet</p>
            <Button
              onClick={() => navigate(createPageUrl(createUrl))}
              variant="outline"
              className="mt-4"
            >
              Create Your First {type}
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <div key={item.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <h4 className="font-bold text-slate-900 truncate">
                      {item.name || item.title}
                    </h4>
                    <Badge className={
                      item.admin_approved ? "bg-green-100 text-green-700" :
                      item.status === 'draft' ? "bg-slate-100 text-slate-700" :
                      item.status === 'active' ? "bg-blue-100 text-blue-700" :
                      "bg-yellow-100 text-yellow-700"
                    }>
                      {item.admin_approved ? 'Approved' : item.status || 'Pending'}
                    </Badge>
                    {item.affiliate_program_ids && item.affiliate_program_ids.length > 0 && (
                      <Badge className="bg-emerald-100 text-emerald-700">
                        <TrendingUp className="w-3 h-3 mr-1" />
                        In {item.affiliate_program_ids.length} Program(s)
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-slate-600 truncate">
                    Created: {format(new Date(item.created_date), 'MMM d, yyyy')}
                  </p>
                  {type === 'product' && (
                    <p className="text-xs text-slate-500">
                      Price: ${item.price} • Stock: {item.stock_quantity || 0}
                    </p>
                  )}
                  {type === 'course' && (
                    <p className="text-xs text-slate-500">
                      Price: ${item.price} • Enrolled: {item.enrolled_count || 0}
                    </p>
                  )}
                  {type === 'job' && (
                    <p className="text-xs text-slate-500">
                      Budget: ${item.budget} • Applications: {item.applications?.length || 0}
                    </p>
                  )}
                </div>
                <div className="flex gap-2 ml-4">
                  <Button
                    onClick={() => navigate(createPageUrl(detailUrl) + "?id=" + item.id)}
                    size="sm"
                    variant="outline"
                    title="View"
                  >
                    <Eye className="w-4 h-4" />
                  </Button>
                  <Button
                    onClick={() => handleEdit(item, type)}
                    size="sm"
                    variant="outline"
                    title="Edit"
                    disabled={isProcessing}
                  >
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button
                    onClick={() => handleSuspend(item, type)}
                    size="sm"
                    variant="outline"
                    title={item.status === 'active' ? 'Suspend' : 'Activate'}
                    disabled={isProcessing}
                  >
                    {item.status === 'active' ? (
                      <PauseCircle className="w-4 h-4" />
                    ) : (
                      <PlayCircle className="w-4 h-4" />
                    )}
                  </Button>
                  <Button
                    onClick={() => setDeleteDialog({ open: true, item, type })}
                    size="sm"
                    variant="outline"
                    className="text-red-600 hover:bg-red-50"
                    title="Delete"
                    disabled={isProcessing}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );

  return (
    <>
      <div className="space-y-6">
        {(userType === 'seller' || userType === 'admin') && (
          <>
            <ContentSection
              title="My Products"
              items={products}
              icon={Package}
              type="product"
              color="text-pink-600"
              createUrl="AddProduct"
              detailUrl="ProductDetail"
            />
            <ContentSection
              title="My Courses"
              items={courses}
              icon={GraduationCap}
              type="course"
              color="text-indigo-600"
              createUrl="CreateCourse"
              detailUrl="CourseDetail"
            />
            <ContentSection
              title="My Jobs"
              items={jobs}
              icon={Briefcase}
              type="job"
              color="text-green-600"
              createUrl="PostJob"
              detailUrl="JobDetail"
            />
          </>
        )}

        {(userType === 'author' || userType === 'admin') && (
          <ContentSection
            title="My Articles"
            items={articles}
            icon={FileText}
            type="article"
            color="text-blue-600"
            createUrl="AddArticle"
            detailUrl="ArticleView"
          />
        )}
      </div>

      <AlertDialog open={deleteDialog.open} onOpenChange={(open) => !open && setDeleteDialog({ open: false, item: null, type: null })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete this {deleteDialog.type}. This action cannot be undone.
              {deleteDialog.item?.affiliate_program_ids?.length > 0 && (
                <div className="mt-2 p-2 bg-amber-50 border border-amber-200 rounded text-amber-800">
                  ⚠️ This item is part of {deleteDialog.item.affiliate_program_ids.length} affiliate program(s). Affiliates will no longer be able to promote it.
                </div>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isProcessing}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isProcessing}
              className="bg-red-600 hover:bg-red-700"
            >
              {isProcessing ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}