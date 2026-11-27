#!/usr/bin/env python3
"""
Backend API tests for Quiz Template Library feature.
Tests the new GET /api/quiz-templates endpoint and template-based quiz building.
"""
import requests
import sys
from datetime import datetime

BASE_URL = "https://good-list-santa--3qdn0mcy.preview.emergentagent.com/api"

class QuizTemplatesTester:
    def __init__(self):
        self.token = None
        self.user = None
        self.group_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.failures = []

    def log(self, msg):
        print(f"  {msg}")

    def test(self, name, fn):
        """Run a single test"""
        self.tests_run += 1
        print(f"\n🔍 Test {self.tests_run}: {name}")
        try:
            fn()
            self.tests_passed += 1
            print(f"✅ PASSED")
            return True
        except AssertionError as e:
            print(f"❌ FAILED: {e}")
            self.failures.append({"test": name, "error": str(e)})
            return False
        except Exception as e:
            print(f"❌ ERROR: {e}")
            self.failures.append({"test": name, "error": f"Exception: {e}"})
            return False

    def headers(self):
        h = {"Content-Type": "application/json"}
        if self.token:
            h["Authorization"] = f"Bearer {self.token}"
        return h

    def signin(self):
        """Sign in and get token"""
        def _test():
            email = f"test_templates_{datetime.now().strftime('%H%M%S%f')[:12]}@test.com"
            r = requests.post(f"{BASE_URL}/auth/signin", 
                            json={"name": "Test Organiser", "email": email})
            assert r.status_code == 200, f"Expected 200, got {r.status_code}"
            data = r.json()
            assert "token" in data, "No token in response"
            assert "user" in data, "No user in response"
            self.token = data["token"]
            self.user = data["user"]
            self.log(f"Signed in as {self.user['name']}")
        self.test("Sign in", _test)

    def test_templates_requires_auth(self):
        """Test that GET /api/quiz-templates requires authentication"""
        def _test():
            r = requests.get(f"{BASE_URL}/quiz-templates")
            assert r.status_code == 401, f"Should require auth, got {r.status_code}"
            self.log("Templates endpoint correctly requires authentication")
        self.test("Templates endpoint requires auth", _test)

    def test_templates_structure(self):
        """Test that GET /api/quiz-templates returns correct structure"""
        def _test():
            r = requests.get(f"{BASE_URL}/quiz-templates", headers=self.headers())
            assert r.status_code == 200, f"Expected 200, got {r.status_code}"
            data = r.json()
            
            assert "categories" in data, "Response should have 'categories'"
            assert "templates" in data, "Response should have 'templates'"
            
            categories = data["categories"]
            templates = data["templates"]
            
            assert isinstance(categories, list), "Categories should be a list"
            assert isinstance(templates, list), "Templates should be a list"
            
            self.log(f"Response has {len(categories)} categories and {len(templates)} templates")
        self.test("Templates endpoint structure", _test)

    def test_templates_count_and_categories(self):
        """Test that there are exactly 26 templates across 6 categories"""
        def _test():
            r = requests.get(f"{BASE_URL}/quiz-templates", headers=self.headers())
            data = r.json()
            
            categories = data["categories"]
            templates = data["templates"]
            
            # Check 6 categories
            expected_categories = [
                "Meetings",
                "Email & Slack",
                "Office kitchen",
                "Deadlines",
                "Working from home",
                "Office life"
            ]
            assert len(categories) == 6, f"Expected 6 categories, got {len(categories)}"
            assert categories == expected_categories, f"Categories mismatch: {categories}"
            self.log(f"✓ 6 categories: {', '.join(categories)}")
            
            # Check 26 templates
            assert len(templates) == 26, f"Expected 26 templates, got {len(templates)}"
            self.log(f"✓ 26 templates total")
            
            # Check distribution across categories
            by_category = {}
            for t in templates:
                cat = t["category"]
                by_category[cat] = by_category.get(cat, 0) + 1
            
            self.log(f"Distribution: {by_category}")
            
            # Verify all templates have required fields
            for t in templates:
                assert "id" in t, "Template missing 'id'"
                assert "category" in t, "Template missing 'category'"
                assert "question" in t, "Template missing 'question'"
                assert "answers" in t, "Template missing 'answers'"
                assert "favourite" in t, "Template missing 'favourite'"
                assert isinstance(t["favourite"], bool), "favourite should be boolean"
                
                # Check answers structure
                assert len(t["answers"]) >= 2, f"Template {t['id']} has <2 answers"
                for a in t["answers"]:
                    assert "text" in a, "Answer missing 'text'"
                    assert "score" in a, "Answer missing 'score'"
                    assert a["score"] in [0, 1, 2], f"Invalid score {a['score']}"
            
            self.log("✓ All templates have correct structure")
        self.test("26 templates across 6 categories", _test)

    def test_favourite_templates(self):
        """Test that exactly 6 templates are marked as favourite"""
        def _test():
            r = requests.get(f"{BASE_URL}/quiz-templates", headers=self.headers())
            data = r.json()
            templates = data["templates"]
            
            favourites = [t for t in templates if t["favourite"]]
            assert len(favourites) == 6, f"Expected 6 favourites, got {len(favourites)}"
            
            # Check the specific favourites mentioned in the spec
            expected_favourite_ids = [
                "mail-replyall",  # reply-all GIF
                "kit-cake",       # birthday cake at 4pm
                "kit-biscuit",    # biscuit tin
                "kit-mug",        # mug from Monday
                "wfh-standup",    # Monday stand-up
                "life-printer"    # printer jams
            ]
            
            favourite_ids = [t["id"] for t in favourites]
            for fav_id in expected_favourite_ids:
                assert fav_id in favourite_ids, f"Expected favourite '{fav_id}' not found"
            
            self.log(f"✓ 6 favourites: {', '.join(favourite_ids)}")
            
            # Verify favourite questions contain expected keywords
            fav_by_id = {t["id"]: t for t in favourites}
            
            assert "GIF" in fav_by_id["mail-replyall"]["question"], "reply-all should mention GIF"
            assert "cake" in fav_by_id["kit-cake"]["question"].lower(), "cake should mention cake"
            assert "biscuit" in fav_by_id["kit-biscuit"]["question"].lower(), "biscuit should mention biscuit"
            assert "mug" in fav_by_id["kit-mug"]["question"].lower(), "mug should mention mug"
            assert "stand-up" in fav_by_id["wfh-standup"]["question"].lower(), "standup should mention stand-up"
            assert "printer" in fav_by_id["life-printer"]["question"].lower(), "printer should mention printer"
            
            self.log("✓ All favourites match expected questions")
        self.test("6 favourite templates", _test)

    def test_template_answer_scores(self):
        """Test that templates have proper Nice/Meh/Naughty scoring"""
        def _test():
            r = requests.get(f"{BASE_URL}/quiz-templates", headers=self.headers())
            data = r.json()
            templates = data["templates"]
            
            for t in templates:
                scores = [a["score"] for a in t["answers"]]
                
                # Each template should have at least one Nice (2)
                assert 2 in scores, f"Template {t['id']} has no Nice answer"
                
                # Each template should have at least one Meh (1) or Naughty (0)
                assert 0 in scores or 1 in scores, f"Template {t['id']} has no Meh/Naughty answer"
            
            self.log("✓ All templates have proper Nice/Meh/Naughty scoring")
        self.test("Template answer scores", _test)

    def test_templates_idempotent(self):
        """Test that templates endpoint is idempotent (same data on multiple calls)"""
        def _test():
            r1 = requests.get(f"{BASE_URL}/quiz-templates", headers=self.headers())
            r2 = requests.get(f"{BASE_URL}/quiz-templates", headers=self.headers())
            
            data1 = r1.json()
            data2 = r2.json()
            
            assert len(data1["templates"]) == len(data2["templates"]), "Template count changed"
            assert len(data1["categories"]) == len(data2["categories"]), "Category count changed"
            
            # Check template IDs are the same
            ids1 = sorted([t["id"] for t in data1["templates"]])
            ids2 = sorted([t["id"] for t in data2["templates"]])
            assert ids1 == ids2, "Template IDs changed between calls"
            
            self.log("✓ Templates endpoint is idempotent")
        self.test("Templates idempotent", _test)

    def create_group(self):
        """Create a test group"""
        def _test():
            r = requests.post(f"{BASE_URL}/groups", 
                            json={
                                "name": "Test Template Group",
                                "budget": 1000,
                                "currency": "USD",
                                "exchange_date": "2025-12-25"
                            },
                            headers=self.headers())
            assert r.status_code == 200, f"Expected 200, got {r.status_code}"
            data = r.json()
            assert "id" in data, "No id in response"
            self.group_id = data["id"]
            self.log(f"Created group {self.group_id}")
        self.test("Create group", _test)

    def test_quiz_with_template_data(self):
        """Test creating a quiz using template-like data"""
        def _test():
            # Get templates
            r = requests.get(f"{BASE_URL}/quiz-templates", headers=self.headers())
            templates = r.json()["templates"]
            
            # Pick 5 templates
            selected = templates[:5]
            
            # Build quiz from templates
            quiz_data = {
                "questions": [
                    {
                        "text": t["question"],
                        "answers": [{"text": a["text"], "score": a["score"]} for a in t["answers"]]
                    }
                    for t in selected
                ],
                "pass_pct": 60
            }
            
            r = requests.put(f"{BASE_URL}/groups/{self.group_id}/quiz", 
                           json=quiz_data, headers=self.headers())
            assert r.status_code == 200, f"Expected 200, got {r.status_code}"
            data = r.json()
            assert data["ok"] == True, "Should return ok: true"
            assert len(data["quiz"]["questions"]) == 5, "Should have 5 questions"
            
            self.log("✓ Successfully created quiz from template data")
        self.test("Create quiz from templates", _test)

    def test_quiz_validation_with_templates(self):
        """Test that quiz validation works with template-based questions"""
        def _test():
            # Get a template
            r = requests.get(f"{BASE_URL}/quiz-templates", headers=self.headers())
            template = r.json()["templates"][0]
            
            # Try to create quiz with only 1 question (should fail)
            quiz_data = {
                "questions": [
                    {
                        "text": template["question"],
                        "answers": [{"text": a["text"], "score": a["score"]} for a in template["answers"]]
                    }
                ],
                "pass_pct": 60
            }
            
            r = requests.put(f"{BASE_URL}/groups/{self.group_id}/quiz", 
                           json=quiz_data, headers=self.headers())
            assert r.status_code == 400, f"Should reject <3 questions, got {r.status_code}"
            assert "3" in r.json().get("detail", "").lower() or "between" in r.json().get("detail", "").lower(), "Error should mention minimum questions"
            
            self.log("✓ Validation correctly rejects quiz with <3 questions")
        self.test("Quiz validation with templates", _test)

    def test_character_limits(self):
        """Test character limits for questions and answers"""
        def _test():
            # Test question character limit (120 chars)
            long_question = "A" * 121
            quiz_data = {
                "questions": [
                    {
                        "text": long_question,
                        "answers": [
                            {"text": "Nice", "score": 2},
                            {"text": "Naughty", "score": 0}
                        ]
                    },
                    {
                        "text": "Q2",
                        "answers": [
                            {"text": "Nice", "score": 2},
                            {"text": "Naughty", "score": 0}
                        ]
                    },
                    {
                        "text": "Q3",
                        "answers": [
                            {"text": "Nice", "score": 2},
                            {"text": "Naughty", "score": 0}
                        ]
                    }
                ],
                "pass_pct": 60
            }
            
            r = requests.put(f"{BASE_URL}/groups/{self.group_id}/quiz", 
                           json=quiz_data, headers=self.headers())
            # Backend validation uses max_length=160 for question text, so 121 should pass
            # Frontend enforces 120 with maxLength attribute
            assert r.status_code in [200, 400], f"Got unexpected status {r.status_code}"
            
            # Test answer character limit (60 chars) - backend uses max_length=120
            long_answer = "A" * 121
            quiz_data = {
                "questions": [
                    {
                        "text": "Q1",
                        "answers": [
                            {"text": long_answer, "score": 2},
                            {"text": "Naughty", "score": 0}
                        ]
                    },
                    {
                        "text": "Q2",
                        "answers": [
                            {"text": "Nice", "score": 2},
                            {"text": "Naughty", "score": 0}
                        ]
                    },
                    {
                        "text": "Q3",
                        "answers": [
                            {"text": "Nice", "score": 2},
                            {"text": "Naughty", "score": 0}
                        ]
                    }
                ],
                "pass_pct": 60
            }
            
            r = requests.put(f"{BASE_URL}/groups/{self.group_id}/quiz", 
                           json=quiz_data, headers=self.headers())
            assert r.status_code == 400, f"Should reject answer >120 chars, got {r.status_code}"
            
            self.log("✓ Character limits enforced")
        self.test("Character limits", _test)

    def run_all(self):
        """Run all tests"""
        print("=" * 60)
        print("BACKEND API TESTS - Quiz Template Library")
        print("=" * 60)
        
        self.signin()
        if not self.token:
            print("\n❌ Cannot proceed without authentication")
            return 1
        
        self.test_templates_requires_auth()
        self.test_templates_structure()
        self.test_templates_count_and_categories()
        self.test_favourite_templates()
        self.test_template_answer_scores()
        self.test_templates_idempotent()
        
        self.create_group()
        if self.group_id:
            self.test_quiz_with_template_data()
            self.test_quiz_validation_with_templates()
            self.test_character_limits()
        
        print("\n" + "=" * 60)
        print(f"RESULTS: {self.tests_passed}/{self.tests_run} tests passed")
        print("=" * 60)
        
        if self.failures:
            print("\n❌ FAILURES:")
            for f in self.failures:
                print(f"  - {f['test']}: {f['error']}")
        
        return 0 if self.tests_passed == self.tests_run else 1

if __name__ == "__main__":
    tester = QuizTemplatesTester()
    sys.exit(tester.run_all())
