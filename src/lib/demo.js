import { emptyData } from "./review.js";
export function demoData() {
  const data = emptyData();
  data.clients = [
    {
      id: "demo-1",
      full_name: "Avery Morgan",
      primary_email: "avery@example.com",
      primary_phone: "(202) 555-0101",
      mailing_address: "100 Example Lane, Sample City",
      source_label: "Synthetic sample",
      source_row_reference: "Households!2",
    },
    {
      id: "demo-2",
      full_name: "Jordan Morgan",
      primary_email: "jordan@example.com",
      primary_phone: "(202) 555-0102",
      source_label: "Synthetic sample",
      source_row_reference: "Households!3",
    },
    {
      id: "demo-3",
      full_name: "Taylor Chen",
      primary_email: "taylor@example.com",
      primary_phone: "(202) 555-0103",
      source_label: "Synthetic sample",
      source_row_reference: "Households!4",
    },
    {
      id: "demo-4",
      full_name: "Riley Brooks",
      primary_email: "riley@example.com",
      primary_phone: "(202) 555-0104",
      source_label: "Synthetic sample",
      source_row_reference: "Households!5",
    },
  ];
  data.policies = [
    {
      id: "policy-1",
      client_id: "demo-1",
      owner_client_id: "demo-1",
      insured_client_id: "demo-2",
      carrier: "Example Life",
      policy_number: "DEMO-1001",
      product_name: "Level Term 20",
      policy_status: "Active",
      annual_premium: 1260,
      face_amount: 500000,
      issue_date: "2020-04-15",
      effective_date: "2020-05-01",
      term_conversion_ending: "2035-04-15",
      end_of_level_period: "2040-05-01",
      source_tab: "Policies",
      source_row_reference: "2",
    },
    {
      id: "policy-2",
      client_id: "demo-1",
      owner_client_id: "demo-1",
      insured_client_id: "demo-1",
      carrier: "Sample Assurance",
      policy_number: "DEMO-1002",
      product_name: "Whole Life",
      policy_status: "Active",
      annual_premium: 3240,
      face_amount: 200000,
      issue_date: "2022-08-10",
      effective_date: "2022-08-10",
      source_tab: "Policies",
      source_row_reference: "3",
    },
    {
      id: "policy-3",
      client_id: "demo-3",
      owner_client_id: "demo-3",
      insured_client_id: "demo-3",
      carrier: "Example Life",
      policy_number: "DEMO-1003",
      product_name: "Level Term 10",
      policy_status: "Active",
      annual_premium: 840,
      issue_date: "2021-02-01",
      end_of_level_period: "2031-02-01",
      source_tab: "Policies",
      source_row_reference: "4",
    },
  ];
  data.client_documents = [
    {
      id: "doc-1",
      client_id: "demo-1",
      policy_id: "policy-1",
      file_name: "Sample policy reference",
      document_type: "Policy contract",
      source_system: "TeraBox",
      source_folder: "/PSF Demo/Avery Morgan",
      document_date: "2020-05-01",
    },
  ];
  data.follow_up_tasks = [
    {
      id: "task-1",
      client_id: "demo-1",
      title: "Confirm preferred contact number",
      due_at: "2026-12-01T17:00:00Z",
      task_status: "open",
    },
    {
      id: "task-2",
      client_id: "demo-3",
      title: "Schedule annual policy review",
      due_at: "2026-12-08T17:00:00Z",
      task_status: "open",
    },
  ];
  data.policy_reviews = [
    {
      id: "review-1",
      client_id: "demo-3",
      reviewed_at: "2026-11-30T17:00:00Z",
      review_status: "in_progress",
      checklist: { "Contact details verified": true },
      notes: "Synthetic example: waiting for document confirmation.",
    },
  ];
  return data;
}
