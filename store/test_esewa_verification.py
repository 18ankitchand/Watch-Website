"""Offline regression tests for the official eSewa sandbox integration."""
import base64
import json
from decimal import Decimal
from types import SimpleNamespace
from uuid import UUID
from django.test import SimpleTestCase
from .esewa import callback_valid, verified_complete, sign, RESPONSE_FIELDS

class SandboxVerificationTests(SimpleTestCase):
    def setUp(self):
        self.payment = SimpleNamespace(pk=UUID('12345678-1234-4234-8234-123456789abc'), amount=Decimal('908.00'))
        self.status = {'status':'COMPLETE','product_code':'EPAYTEST','transaction_uuid':str(self.payment.pk),'total_amount':'908.00','ref_id':'TEST-REF'}

    def test_provider_status_matches(self):
        self.assertTrue(verified_complete(self.payment, self.status))

    def test_provider_mismatch_is_rejected(self):
        for field, value in [('status','PENDING'),('status','CANCELED'),('product_code','OTHER'),('transaction_uuid','other'),('total_amount','907.99'),('ref_id',''),('ref_id',None),('ref_id','x'*101)]:
            with self.subTest(field=field,value=value):
                self.assertFalse(verified_complete(self.payment,{**self.status,field:value}))

    def test_missing_provider_fields(self):
        for field in self.status:
            with self.subTest(field=field):
                self.assertFalse(verified_complete(self.payment,{k:v for k,v in self.status.items() if k!=field}))

    def callback(self, changes=None, signature=None):
        data = {**self.status,'transaction_code':'TEST-REF','signed_field_names':RESPONSE_FIELDS,**(changes or {})}
        data['signature'] = signature if signature is not None else sign(data, RESPONSE_FIELDS)
        return base64.b64encode(json.dumps(data).encode()).decode()

    def test_valid_callback(self):
        self.assertTrue(callback_valid(self.payment,self.callback()))

    def test_callback_tampering(self):
        for changes in [{'total_amount':'1.00'},{'status':'PENDING'},{'product_code':'OTHER'},{'transaction_uuid':'other'},{'signed_field_names':'status'}]:
            with self.subTest(changes=changes):
                self.assertFalse(callback_valid(self.payment,self.callback(changes)))
        self.assertFalse(callback_valid(self.payment,self.callback(signature='invalid')))

    def test_malformed_callbacks(self):
        for value in ['', 'not base64!', 'x'*8193, base64.b64encode(b'not json').decode()]:
            with self.subTest(value=value[:20]):
                self.assertFalse(callback_valid(self.payment,value))
