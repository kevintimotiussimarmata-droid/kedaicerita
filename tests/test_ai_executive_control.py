import unittest
from scripts.executive_control import assess, build_skill_status_map, count_equivalent_attempts, validate_blocker, validate_completion, validate_context

class ExecutiveControlTests(unittest.TestCase):
    def test_unproven_repository_claim_requires_evidence(self):
        self.assertEqual(assess({"objective_locked": True, "repository_claim": "deployed", "claim_evidence": False})["action"], "evidence-gate")

    def test_completion_requires_evidence(self):
        result = validate_completion({"requirements": [{"id": "tests", "mandatory": True}], "tests_required": True, "tests_run": False})
        self.assertFalse(result["complete"])
        self.assertIn("tests-not-run", result["missing"])

    def test_blocker_requires_full_contract(self):
        self.assertFalse(validate_blocker({"condition": "missing", "evidence": "log"})["valid"])
        valid = {"condition": "permission gate", "evidence": "403 response", "bounded_recovery": "retried once", "alternatives": [{"available": False, "evidence": "no alternative"}], "missing": "authorized access"}
        self.assertTrue(validate_blocker(valid)["valid"])

    def test_semantically_equivalent_attempts_are_counted(self):
        action = {"hypothesis": "missing binding", "expected_evidence": "binding list", "target_failure": "worker startup", "intended_outcome": "worker starts", "command": "wrangler deploy"}
        self.assertEqual(count_equivalent_attempts([{**action, "command": "npx wrangler deploy"}], action), 2)

    def test_status_map_excludes_self_recursion(self):
        result = build_skill_status_map(["all-the-medicine", "evidence-gate", "install-framework"], {"active_skills": ["evidence-gate"], "is_framework_task": False})
        self.assertNotIn("all-the-medicine", result)
        self.assertEqual(result["evidence-gate"], "ACTIVE")
        self.assertEqual(result["install-framework"], "NOT_APPLICABLE")

    def test_context_compression_preserves_required_fields(self):
        self.assertFalse(validate_context({"required_fields": ["security", "evidence"], "preserved": ["security"]})["safe"])
        self.assertTrue(validate_context({"required_fields": ["security"], "preserved": ["security"]})["safe"])

if __name__ == "__main__":
    unittest.main()
